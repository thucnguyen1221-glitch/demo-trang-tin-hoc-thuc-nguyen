const REGISTRATION_HEADERS = [
  'Thời điểm gửi', 'Họ và tên', 'Điện thoại / Zalo', 'Khóa học', 'Thời gian muốn học',
  'Trạng thái liên hệ', 'Mã đăng ký', 'Trạng thái email', 'Ghi chú'
];

function registrationSettings() {
  return PropertiesService.getScriptProperties().getProperties();
}

function registrationSheet(settings) {
  const workbook = SpreadsheetApp.openById(settings.SPREADSHEET_ID);
  const title = settings.SHEET_NAME || 'Đăng ký tư vấn';
  const sheet = workbook.getSheetByName(title) || workbook.insertSheet(title);
  if (!sheet.getLastRow()) {
    sheet.appendRow(REGISTRATION_HEADERS);
    sheet.setFrozenRows(1);
  }
  const headers = sheet.getRange(1, 1, 1, REGISTRATION_HEADERS.length).getValues()[0];
  if (headers.some((header, index) => header !== REGISTRATION_HEADERS[index])) {
    throw new Error('Tên hoặc thứ tự các cột đăng ký không khớp.');
  }
  return sheet;
}

function registrationResponse(saved) {
  return ContentService.createTextOutput(JSON.stringify({ saved }))
    .setMimeType(ContentService.MimeType.JSON);
}

function registrationSecretMatches(actual, expected) {
  if (typeof actual !== 'string' || !expected || expected.length < 32 ||
      actual.length !== expected.length) return false;
  let difference = 0;
  for (let index = 0; index < actual.length; index++) {
    difference |= actual.charCodeAt(index) ^ expected.charCodeAt(index);
  }
  return difference === 0;
}

function sendRegistrationNotice(sheet, row, settings) {
  const status = sheet.getRange(row, 8);
  const previous = status.getValue();
  if (previous !== 'Chờ gửi' && previous !== 'Gửi lỗi') return;
  status.setValue('Đang gửi');
  SpreadsheetApp.flush();
  try {
    const url = sheet.getParent().getUrl() + '#gid=' + sheet.getSheetId();
    MailApp.sendEmail(settings.NOTIFICATION_EMAIL, '[Tin học Thức Nguyễn EDU] Có đăng ký tư vấn mới',
      'Có một lượt đăng ký tư vấn mới. Mở bảng tính để xem và đánh dấu đã liên hệ:\n' + url);
  } catch (error) {
    status.setValue('Gửi lỗi');
    return;
  }
  status.setValue('Đã gửi');
}

function doPost(event) {
  const raw = event && event.postData && event.postData.contents;
  if (typeof raw !== 'string' || raw.length > 4096) return registrationResponse(false);
  let data;
  try { data = JSON.parse(raw); }
  catch (error) { return registrationResponse(false); }
  const settings = registrationSettings();
  if (!data || !registrationSecretMatches(data.secret, settings.WEBHOOK_SECRET) ||
      !settings.NOTIFICATION_EMAIL || !settings.SPREADSHEET_ID ||
      typeof data.id !== 'string' || !/^[a-f0-9-]{36}$/.test(data.id) ||
      typeof data.name !== 'string' || !data.name.trim() || data.name.length > 120 ||
      typeof data.phone !== 'string' || !/^\d{9,11}$/.test(data.phone) ||
      typeof data.course !== 'string' || data.course.length > 160 ||
      typeof data.schedule !== 'string' || data.schedule.length > 160 ||
      typeof data.notes !== 'string' || data.notes.length > 240) return registrationResponse(false);

  const lock = LockService.getScriptLock();
  lock.waitLock(10000);
  try {
    const sheet = registrationSheet(settings);
    const count = sheet.getLastRow() - 1;
    const existing = count ? sheet.getRange(2, 7, count, 1).createTextFinder(data.id)
      .matchEntireCell(true).findNext() : null;
    if (existing) return registrationResponse(true);

    // The leading apostrophe stores submitted values as literal text, including phone numbers.
    const textFields = [data.name, data.phone, data.course, data.schedule].map(value => "'" + value);
    sheet.appendRow([new Date(), ...textFields, 'Chưa liên hệ', data.id, 'Chờ gửi', "'" + data.notes]);
    SpreadsheetApp.flush();
    sendRegistrationNotice(sheet, sheet.getLastRow(), settings);
    return registrationResponse(true);
  } finally {
    try { SpreadsheetApp.flush(); } finally { lock.releaseLock(); }
  }
}

// Run from the script editor to resend failed notices using existing rows.
function retryRegistrationEmails() {
  const lock = LockService.getScriptLock();
  lock.waitLock(10000);
  try {
    const settings = registrationSettings();
    const sheet = registrationSheet(settings);
    const count = sheet.getLastRow() - 1;
    if (!count) return;
    const statuses = sheet.getRange(2, 8, count, 1).getValues();
    let attempted = 0;
    for (let index = 0; index < statuses.length && attempted < 20; index++) {
      const status = statuses[index][0];
      if (status === 'Chờ gửi' || status === 'Gửi lỗi') {
        sendRegistrationNotice(sheet, index + 2, settings);
        attempted++;
      }
    }
    SpreadsheetApp.flush();
  } finally {
    lock.releaseLock();
  }
}
