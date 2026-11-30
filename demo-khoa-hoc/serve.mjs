import { createServer } from 'node:http';
import { createHash, randomBytes } from 'node:crypto';
import { readFile, stat } from 'node:fs/promises';
import { createReadStream } from 'node:fs';
import { extname } from 'node:path';
import { AccountError, accountRole, accounts, changeAccount, isUsername, levels, passwordMatches, studentDetails } from './learning-accounts.mjs';
import { submitConsultation } from './consultation.mjs';
import { examSchedule } from './exam-schedule.mjs';
import { quizzes, wordGuide, officePractice } from './private-learning/materials.mjs';

const port = Number(process.env.DEMO_LEARNING_PORT || 8787);
const localOrigin = 'http://127.0.0.1:' + port;
const origin = process.env.DEMO_PUBLIC_ORIGIN ? new URL(process.env.DEMO_PUBLIC_ORIGIN).origin : localOrigin;
const allowedHosts = new Set([new URL(localOrigin).host, new URL(origin).host]);
const seoFiles = new Map([
  ['/robots.txt', 'text/plain; charset=utf-8'],
  ['/sitemap.xml', 'application/xml; charset=utf-8'],
]);
const maxAge = 8 * 60 * 60;
const mediaTypes = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8', '.png': 'image/png', '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg', '.svg': 'image/svg+xml', '.mp4': 'video/mp4', '.otf': 'font/otf'
};
const sessions = new Map();
const loginLimits = {
  student: { failures: 0, retryAt: 0 },
  admin: { failures: 0, retryAt: 0 },
};

function json(response, status, data) {
  response.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' });
  response.end(JSON.stringify(data));
}

function cookieName(role) {
  return role === 'admin' ? 'demo_learning_admin' : 'demo_learning';
}

function sessionKey(request, role) {
  const value = new RegExp('(?:^|;\\s*)' + cookieName(role) + '=([a-f0-9]{64})(?:;|$)')
    .exec(request.headers.cookie || '')?.[1];
  return value ? createHash('sha256').update(value).digest('hex') : '';
}

function setCookie(response, role, value, age) {
  const secure = origin.startsWith('https:') ? '; Secure' : '';
  response.setHeader('Set-Cookie', cookieName(role) + '=' + value +
    '; Path=/; HttpOnly; SameSite=Strict; Max-Age=' + age + secure);
}

async function readJson(request) {
  const chunks = [];
  let size = 0;
  for await (const chunk of request) {
    size += chunk.length;
    if (size > 4096) throw new AccountError(413, 'Thông tin gửi quá dài.');
    chunks.push(chunk);
  }
  try { return JSON.parse(Buffer.concat(chunks)); }
  catch { throw new AccountError(400, 'Thông tin gửi không hợp lệ.'); }
}

async function login(request, response, role) {
  const now = Date.now();
  const limit = loginLimits[role];
  if (limit.retryAt <= now) {
    limit.failures = 0;
    limit.retryAt = now + 60_000;
  }
  if (++limit.failures > 12) return json(response, 429, { message: 'Thử lại sau một phút.' });
  const { username, password } = await readJson(request) || {};
  if (!isUsername(username) || typeof password !== 'string' || password.length > 128) {
    return json(response, 400, { message: 'Thông tin đăng nhập không hợp lệ.' });
  }
  const account = (await accounts()).get(username);
  if (!await passwordMatches(account, password) || accountRole(account) !== role || account.locked) {
    return json(response, 401, { message: 'Tên đăng nhập hoặc mật khẩu chưa đúng, hoặc tài khoản đã khóa.' });
  }
  limit.failures = Math.max(0, limit.failures - 1);
  const value = randomBytes(32).toString('hex');
  sessions.delete(sessionKey(request, role));
  for (const [key, session] of sessions) if (session.expires <= now) sessions.delete(key);
  sessions.set(createHash('sha256').update(value).digest('hex'), {
    username, role, digest: account.digest, revision: account.revision, expires: now + maxAge * 1000
  });
  setCookie(response, role, value, maxAge);
  return json(response, 200, {});
}

async function currentAccount(request, response, role) {
  const key = sessionKey(request, role);
  const session = sessions.get(key);
  if (!session || session.role !== role || session.expires <= Date.now()) return null;
  const account = (await accounts()).get(session.username);
  if (account && accountRole(account) === role && !account.locked &&
      account.digest === session.digest && account.revision === session.revision) return account;

  sessions.delete(key);
  setCookie(response, role, '', 0);
  return null;
}

async function manageAccounts(request, response) {
  if (request.method === 'GET') {
    const students = [...await accounts()]
      .filter(([, account]) => accountRole(account) === 'student')
      .map(([username, account]) => studentDetails(username, account));
    return json(response, 200, { students });
  }
  if (request.method !== 'POST') return json(response, 405, {});
  const data = await readJson(request);
  if (data?.action === 'add' && typeof data.name === 'string' && Array.isArray(data.courses) && data.courses.length) {
    const result = await changeAccount('add', data.username, { name: data.name, courses: data.courses });
    return json(response, 201, result);
  }
  if (data?.action === 'update' && typeof data.name === 'string' && Array.isArray(data.courses)) {
    const result = await changeAccount('update', data.username, { name: data.name, courses: data.courses });
    return json(response, 200, result);
  }
  if (data?.action === 'lock' && typeof data.locked === 'boolean') {
    return json(response, 200, await changeAccount('update', data.username, { locked: data.locked }));
  }
  if (data?.action === 'reset') return json(response, 200, await changeAccount('reset', data.username));
  return json(response, 400, { message: 'Kiểm tra họ tên, tên đăng nhập và các khóa đã chọn.' });
}

async function handleApi(request, response, path) {
  if (request.method === 'POST' && request.headers.origin !== origin) {
    return json(response, 403, { message: 'Hãy mở bản demo bằng đúng địa chỉ máy chủ.' });
  }
  const role = path.startsWith('/api/learning/admin/') ? 'admin' : 'student';
  const prefix = role === 'admin' ? '/api/learning/admin/' : '/api/learning/';
  const action = path.slice(prefix.length);
  if (request.method === 'POST' && action === 'login') return login(request, response, role);
  if (request.method === 'POST' && action === 'logout') {
    sessions.delete(sessionKey(request, role));
    setCookie(response, role, '', 0);
    return json(response, 200, {});
  }

  if (role === 'admin') {
    if (!await currentAccount(request, response, role)) {
      return json(response, 401, { message: 'Hãy đăng nhập quản trị để tiếp tục.' });
    }
    return action === 'accounts' ? manageAccounts(request, response) : json(response, 404, {});
  }
  if (request.method === 'GET' && action === 'session') {
    const account = await currentAccount(request, response, role);
    return account ? json(response, 200, { courses: account.courses }) : json(response, 401, {});
  }
  if (request.method !== 'GET' || !levels.includes(action)) return json(response, 404, {});
  const account = await currentAccount(request, response, role);
  if (!account) return json(response, 401, { message: 'Hãy đăng nhập để mở tệp.' });
  if (!account.courses.includes(action)) {
    return json(response, 403, { message: 'Tài khoản chưa được cấp quyền khóa này.' });
  }
  if (action === 'office') return json(response, 200, officePractice);
  return json(response, 200, { questions: quizzes[action], guide: action === 'basic' ? wordGuide : [] });
}

async function serveBasicClassroom(request, response) {
  if (request.method !== 'GET' && request.method !== 'HEAD') return json(response, 405, {});
  const account = await currentAccount(request, response, 'student');
  if (!account?.courses.includes('basic')) {
    response.writeHead(303, { Location: '/hoc-vien.html?quyen=co-ban', 'Cache-Control': 'no-store' });
    return response.end();
  }
  const content = await readFile(new URL('./private-learning/cntt-co-ban.html', import.meta.url));
  response.writeHead(200, {
    'Content-Type': 'text/html; charset=utf-8',
    'Cache-Control': 'no-store',
    'X-Robots-Tag': 'noindex',
    'Content-Security-Policy': "default-src 'none'; style-src 'unsafe-inline'; img-src data:; base-uri 'none'; frame-ancestors 'self'; form-action 'none'",
    'Referrer-Policy': 'no-referrer',
  });
  response.end(request.method === 'HEAD' ? undefined : content);
}

async function serveFile(request, response, path) {
  if (!['GET', 'HEAD'].includes(request.method)) return json(response, 405, {});
  const seoType = seoFiles.get(path);
  if (seoType) {
    const source = await readFile(new URL('.' + path, import.meta.url), 'utf8');
    const body = source.replaceAll('http://127.0.0.1:8787', origin);
    response.writeHead(200, { 'Content-Type': seoType, 'Content-Length': Buffer.byteLength(body) });
    return response.end(request.method === 'HEAD' ? undefined : body);
  }
  const relative = path === '/' ? 'index.html' : path.slice(1);
  const type = mediaTypes[extname(relative)];
  if (!type || !/^(?:[\w-]+\.(?:html|css|js)|(?:img|video)\/(?:[\w-]+\/)*[\w-]+\.(?:png|jpe?g|svg|mp4)|fonts\/[\w-]+\.otf)$/i.test(relative)) {
    return json(response, 404, {});
  }
  const file = new URL(relative, import.meta.url);
  let info;
  try { info = await stat(file); } catch { return json(response, 404, {}); }
  if (!info.isFile()) return json(response, 404, {});
  response.writeHead(200, { 'Content-Type': type, 'Content-Length': info.size });
  if (request.method === 'HEAD') return response.end();
  const stream = createReadStream(file);
  stream.on('error', () => response.destroy());
  response.on('close', () => stream.destroy());
  stream.pipe(response);
}

const [command, username, courseList] = process.argv.slice(2);
const cliActions = { add: 'add', courses: 'update', reset: 'reset', revoke: 'revoke',
  'admin-init': 'add', 'admin-reset': 'reset' };
if (Object.hasOwn(cliActions, command)) {
  try {
    const role = command.startsWith('admin-') ? 'admin' : 'student';
    const courses = command === 'add' || command === 'courses' ? (courseList || '').split(',') : undefined;
    const result = await changeAccount(cliActions[command], username, { courses, role });
    process.stdout.write(result.password
      ? 'Tên đăng nhập: ' + username + '\nMật khẩu: ' + result.password + '\n'
      : 'Đã cập nhật quyền học viên.\n');
  } catch (error) {
    console.error(error.message);
    process.exitCode = 1;
  }
} else {
  createServer(async (request, response) => {
    response.setHeader('X-Content-Type-Options', 'nosniff');
    try {
      if (!allowedHosts.has(request.headers.host)) return json(response, 403, {});
      const path = new URL(request.url, origin).pathname;
      if (path === '/lop-cntt-co-ban') return await serveBasicClassroom(request, response);
      if (path === '/api/exam-schedule' && request.method === 'GET') return json(response, 200, await examSchedule());
      if (path === '/api/consultation') return json(response, ...await submitConsultation(request, origin));
      if (path.startsWith('/api/learning/')) return await handleApi(request, response, path);
      return await serveFile(request, response, path);
    } catch (error) {
      if (error instanceof AccountError && !response.headersSent) return json(response, error.status, { message: error.message });
      console.error(error.message);
      if (!response.headersSent) json(response, 500, { message: 'Máy chủ chưa tải được tài liệu.' });
      else response.destroy();
    }
  }).listen(port, '127.0.0.1', () => process.stdout.write(localOrigin + '/index.html\n'));
}
