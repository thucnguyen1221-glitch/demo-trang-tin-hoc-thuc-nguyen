const source = 'https://dtc.tdmu.edu.vn/danhsachkhoathi';
const hour = 60 * 60 * 1000;
const schoolDate = new Intl.DateTimeFormat('sv-SE', { timeZone: 'Asia/Ho_Chi_Minh' });
let cached;
let pending;
let nextCheck = 0;

function plainText(html) {
  return html.replace(/<[^>]*>/g, ' ')
    .replace(/&#(x[0-9a-f]+|\d+);/gi, (_, code) => {
      const value = code.toLowerCase().startsWith('x') ? parseInt(code.slice(1), 16) : Number(code);
      return value <= 0x10ffff ? String.fromCodePoint(value) : ' ';
    })
    .replace(/&nbsp;/gi, ' ').replace(/\s+/g, ' ').trim().normalize('NFC');
}

export function parseExamNotices(html) {
  const rows = new Map();
  for (const [, path, markup] of html.matchAll(/<a\b[^>]*\bhref=["'](\/p\/\d+)["'][^>]*>([\s\S]*?)<\/a>/gi)) {
    const title = plainText(markup.match(/<strong\b[^>]*>([\s\S]*?)<\/strong>/i)?.[1] || '');
    const date = title.match(/tổ chức thi.*chứng chỉ ứng dụng CNTT.*ngày\s+(\d{1,2})\s+tháng\s+(\d{1,2})\s+năm\s+(\d{4})/i);
    if (!date) continue;
    const [, day, month, year] = date;
    const examDate = year + '-' + month.padStart(2, '0') + '-' + day.padStart(2, '0');
    const parsed = new Date(examDate);
    if (!Number.isFinite(parsed.getTime()) || parsed.toISOString().slice(0, 10) !== examDate) continue;
    const details = plainText(markup);
    const deadline = '(\\d{1,2}:\\d{2}\\s+ngày\\s+\\d{1,2}/\\d{1,2}/\\d{4})';
    const inPerson = details.match(new RegExp('Tại trung tâm\\s*:\\s*' + deadline, 'i'))?.[1];
    const online = details.match(new RegExp('Trực tuyến(?:\\s*\\(online\\))?\\s*:\\s*' + deadline, 'i'))?.[1];
    rows.set(path, { date: examDate, url: new URL(path, source).href, online, inPerson });
  }
  return [...rows.values()].sort((a, b) => a.date.localeCompare(b.date));
}

async function refresh() {
  try {
    const response = await fetch(source, { redirect: 'error', signal: AbortSignal.timeout(5000) });
    if (!response.ok) throw new Error('Nguồn lịch thi chưa phản hồi.');
    const notices = parseExamNotices(await response.text());
    if (!notices.length) throw new Error('Chưa đọc được danh sách đợt thi.');
    cached = { notices, checkedAt: new Date().toISOString() };
    nextCheck = Date.now() + hour;
  } catch {
    nextCheck = Date.now() + 5 * 60 * 1000;
  }
}

export async function examSchedule() {
  if (Date.now() >= nextCheck) {
    pending ??= refresh().finally(() => { pending = undefined; });
    await pending;
  }
  if (!cached) return { unavailable: true };
  const today = schoolDate.format();
  return {
    upcoming: cached.notices.find(notice => notice.date >= today) ?? null,
    latest: cached.notices.at(-1),
    checkedAt: cached.checkedAt,
    stale: Date.now() - Date.parse(cached.checkedAt) >= hour,
  };
}
