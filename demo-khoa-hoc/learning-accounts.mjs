import { randomBytes, scrypt as deriveKey, timingSafeEqual } from 'node:crypto';
import { mkdir, readFile, rename, rm, writeFile } from 'node:fs/promises';
import { dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { promisify } from 'node:util';

const scrypt = promisify(deriveKey);
export const accountFile = process.env.DEMO_LEARNING_ACCOUNTS ||
  fileURLToPath(new URL('../classroom-data/demo-learning-accounts.json', import.meta.url));
const dummySalt = randomBytes(16).toString('hex');
export const levels = ['basic', 'advanced', 'office'];
export const isUsername = value => typeof value === 'string' && /^[a-z0-9][a-z0-9._-]{0,63}$/.test(value);

export class AccountError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

export async function accounts() {
  try {
    return new Map(Object.entries(JSON.parse(await readFile(accountFile, 'utf8'))));
  } catch (error) {
    if (error.code === 'ENOENT') return new Map();
    throw error;
  }
}

export function accountRole(account) {
  return account?.role === 'admin' ? 'admin' : 'student';
}

export function studentDetails(username, account) {
  return { username, name: account.name || '', courses: account.courses, locked: account.locked === true,
    expiresOn: account.expiresOn || '', expired: isExpired(account), test: account.test === true };
}

export function isExpired(account, now = Date.now()) {
  return Boolean(account?.expiresOn && now >= Date.parse(account.expiresOn + 'T17:00:00Z'));
}

export async function passwordMatches(account, password) {
  const digest = await scrypt(password, account?.salt || dummySalt, 64);
  const expected = account ? Buffer.from(account.digest, 'hex') : Buffer.alloc(64);
  return timingSafeEqual(digest, expected) && Boolean(account);
}

async function newPassword(password = randomBytes(18).toString('base64url')) {
  const salt = randomBytes(16).toString('hex');
  const digest = (await scrypt(password, salt, 64)).toString('hex');
  return { password, credentials: { salt, digest } };
}

export async function changeAccount(action, username, {
  courses, name, role = 'student', locked, expiresOn, test, currentPassword, nextPassword,
} = {}) {
  if (!isUsername(username)) throw new AccountError(400, 'Tên đăng nhập chỉ dùng chữ thường, số, dấu chấm, gạch dưới hoặc gạch ngang.');
  if (courses !== undefined && (!Array.isArray(courses) || courses.some(course => !levels.includes(course)))) {
    throw new AccountError(400, 'Khóa học đã chọn không hợp lệ.');
  }
  if (name !== undefined && (typeof name !== 'string' || !name.trim() || name.trim().length > 120)) {
    throw new AccountError(400, 'Nhập họ và tên, tối đa 120 ký tự.');
  }
  if (locked !== undefined && typeof locked !== 'boolean') {
    throw new AccountError(400, 'Trạng thái tài khoản không hợp lệ.');
  }
  if (expiresOn !== undefined && expiresOn !== '') {
    const date = typeof expiresOn === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(expiresOn)
      ? new Date(expiresOn + 'T00:00:00Z') : new Date(NaN);
    if (!Number.isFinite(date.valueOf()) || date.toISOString().slice(0, 10) !== expiresOn) {
      throw new AccountError(400, 'Ngày hết hạn không hợp lệ.');
    }
  }

  await mkdir(dirname(accountFile), { recursive: true, mode: 0o700 });
  const lock = accountFile + '.lock';
  try { await mkdir(lock, { mode: 0o700 }); }
  catch (error) {
    if (error.code === 'EEXIST') throw new AccountError(409, 'Danh sách đang được cập nhật. Anh chị thử lại trong giây lát.');
    throw error;
  }
  const temporary = accountFile + '.tmp';
  try {
    const list = await accounts();
    const existing = list.get(username);
    if (action === 'add' && existing) throw new AccountError(409, 'Tên đăng nhập đã được cấp.');
    if (action !== 'add' && (!existing || accountRole(existing) !== role)) {
      throw new AccountError(404, 'Tài khoản không tồn tại.');
    }
    if (action === 'add' && role === 'admin' && [...list.values()].some(account => accountRole(account) === 'admin')) {
      throw new AccountError(409, 'Trang đã có tài khoản quản trị.');
    }

    let account = existing;
    let password;
    switch (action) {
      case 'add':
      case 'reset': {
        const generated = await newPassword();
        password = generated.password;
        account = {
          ...(existing || {
            role, courses: [...new Set(courses || [])], ...(name ? { name: name.trim() } : {}),
            ...(expiresOn ? { expiresOn } : {}), ...(test === true ? { test: true } : {}),
          }),
          ...generated.credentials,
          mustChangePassword: role === 'student',
        };
        list.set(username, account);
        break;
      }
      case 'change-password': {
        if (existing.locked || isExpired(existing)) throw new AccountError(401, 'Tài khoản đã khóa hoặc hết hạn.');
        if (typeof currentPassword !== 'string' || currentPassword.length > 128 ||
            !await passwordMatches(existing, currentPassword)) {
          throw new AccountError(403, 'Mật khẩu hiện tại chưa đúng.');
        }
        if (typeof nextPassword !== 'string' || nextPassword.length < 12 ||
            nextPassword.length > 128 || nextPassword === currentPassword) {
          throw new AccountError(400, 'Mật khẩu mới cần từ 12 đến 128 ký tự và khác mật khẩu hiện tại.');
        }
        const { credentials } = await newPassword(nextPassword);
        account = { ...existing, ...credentials, mustChangePassword: false };
        list.set(username, account);
        break;
      }
      case 'update':
        account = {
          ...existing,
          ...(name !== undefined ? { name: name.trim() } : {}),
          ...(courses !== undefined ? { courses: [...new Set(courses)] } : {}),
          ...(locked !== undefined ? { locked } : {}),
          ...(expiresOn !== undefined ? { expiresOn } : {}),
          ...((locked === true && !existing.locked) || (expiresOn !== undefined && expiresOn !== (existing.expiresOn || ''))
            ? { revision: randomBytes(16).toString('hex') } : {}),
        };
        list.set(username, account);
        break;
      case 'revoke':
        list.delete(username);
        break;
      case 'delete-test':
        if (!existing.test) throw new AccountError(403, 'Chỉ được xóa tài khoản đã đánh dấu là tài khoản thử.');
        list.delete(username);
        break;
      default:
        throw new AccountError(400, 'Thao tác tài khoản không hợp lệ.');
    }
    await writeFile(temporary, JSON.stringify(Object.fromEntries(list), null, 2) + '\n', { mode: 0o600 });
    await rename(temporary, accountFile);
    return { account: studentDetails(username, account), ...(password ? { password } : {}) };
  } finally {
    try { await rm(temporary, { force: true }); }
    finally { await rm(lock, { recursive: true }); }
  }
}
