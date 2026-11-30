const message = 'Chưa gửi được đăng ký. Anh chị thử lại hoặc nhắn Zalo cho thầy nhé.';

export async function submitConsultation(request, origin) {
  if (request.method !== 'POST') return [405, {}];
  if (request.headers.origin !== origin) return [403, { message }];

  const endpoint = process.env.DEMO_CONSULTATION_URL || '';
  const secret = process.env.DEMO_CONSULTATION_SECRET || '';
  if (!/^https:\/\/script\.google\.com\/macros\/s\/[\w-]+\/exec$/.test(endpoint) || secret.length < 32) {
    return [503, { message: 'Biểu mẫu chưa kết nối Google Sheets. Anh chị có thể nhắn Zalo cho thầy.' }];
  }

  const chunks = [];
  let size = 0;
  for await (const chunk of request) {
    size += chunk.length;
    if (size > 4096) return [413, { message }];
    chunks.push(chunk);
  }
  let data;
  try { data = JSON.parse(Buffer.concat(chunks)); }
  catch { return [400, { message }]; }

  const id = data?.id;
  const name = typeof data?.name === 'string' ? data.name.trim() : '';
  const phone = typeof data?.phone === 'string' ? data.phone.replace(/\D/g, '') : '';
  const course = typeof data?.course === 'string' ? data.course.trim() : '';
  const schedule = typeof data?.schedule === 'string' ? data.schedule.trim() : '';
  const notes = typeof data?.notes === 'string' ? data.notes.trim() : '';
  if (typeof id !== 'string' || !/^[a-f0-9-]{36}$/.test(id) || !name || name.length > 120 ||
      !/^\d{9,11}$/.test(phone) || data.phone.length > 40 || course.length > 160 || schedule.length > 160 || notes.length > 240) {
    return [400, { message: 'Anh chị kiểm tra họ tên, số điện thoại và độ dài thông tin trước khi gửi.' }];
  }
  try {
    const response = await fetch(endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ secret, id, name, phone, course, schedule, notes }),
      signal: AbortSignal.timeout(20000),
    });
    if (!response.ok) return [502, { message }];
    const saved = await response.json();
    if (saved?.saved === true) return [200, { saved: true }];
  } catch {
    return [502, { message }];
  }
  return [502, { message }];
}
