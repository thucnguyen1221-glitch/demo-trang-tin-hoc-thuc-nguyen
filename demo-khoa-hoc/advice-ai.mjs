import { adviceTopics, findAdvice } from './advice-faq.js';

const key = process.env.DEMO_GEMINI_API_KEY?.trim();
const model = process.env.DEMO_GEMINI_MODEL?.trim() || 'gemini-3.5-flash-lite';
export const adviceAiEnabled = Boolean(key && /^gemini-[a-z\d.-]+$/.test(model));

const aiInstructions = [
  'Bạn là trợ lý tư vấn tuyển sinh bằng tiếng Việt của Tin học Thức Nguyễn EDU.',
  'Chỉ dùng dữ kiện bên dưới. Trả lời tối đa ba câu, bằng văn bản thuần, không viết URL.',
  'Hỏi một câu ngắn khi chưa rõ nhu cầu. Với câu hỏi khác phạm vi, mời liên hệ thầy Thức.',
  'Không suy đoán học phí, số buổi, lịch học, ngày thi, lệ phí, giờ tiếp khách hoặc chỗ gửi xe.',
  'Không hỏi thông tin cá nhân, không xác nhận giữ chỗ và không nhận thông tin đăng ký.',
  ...adviceTopics.map(topic => topic.label + ' — ' + topic.answer),
].join('\n');

let limit = { minute: -1, requests: 0, day: -1, daily: 0 };

export async function answerAdvice(question) {
  if (typeof question !== 'string' || !question.trim() || question.length > 400) {
    return [400, { message: 'Anh chị nhập câu hỏi từ 1 đến 400 ký tự.' }];
  }
  const { answer, link } = findAdvice(question);
  const fallback = [200, { answer, link, ai: false }];
  if (!adviceAiEnabled) return fallback;

  // Contact details belong in the existing consultation form, never in a Gemini request.
  if (/@|\d(?:[ .()-]*\d){8}|\bhttps?:\/\//i.test(question)) {
    return [400, { message: 'Anh chị vui lòng bỏ email, số điện thoại, mã cá nhân hoặc đường dẫn khỏi câu hỏi.' }];
  }
  const minute = Math.floor(Date.now() / 60_000);
  const day = Math.floor(minute / 1440);
  if (limit.day !== day) limit = { minute, requests: 0, day, daily: 0 };
  if (limit.minute !== minute) { limit.minute = minute; limit.requests = 0; }
  if (limit.requests >= 12 || limit.daily >= 250) return fallback;
  limit.requests++;
  limit.daily++;

  try {
    const response = await fetch('https://generativelanguage.googleapis.com/v1beta/models/' + model + ':generateContent', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'x-goog-api-key': key },
      signal: AbortSignal.timeout(8000),
      body: JSON.stringify({
        systemInstruction: { parts: [{ text: aiInstructions }] },
        contents: [{ role: 'user', parts: [{ text: question }] }],
        generationConfig: { maxOutputTokens: 300, thinkingConfig: { thinkingLevel: 'MINIMAL' } },
      }),
    });
    if (!response.ok) return fallback;
    const candidate = (await response.json())?.candidates?.[0];
    if (candidate?.finishReason !== 'STOP') return fallback;
    const text = candidate.content?.parts?.filter(part => !part.thought).map(part => part.text || '').join('').trim();
    if (text && text.length <= 1100) return [200, { answer: text, link, ai: true }];
  } catch {
    // Leave the public FAQ available when the provider cannot answer.
  }
  return fallback;
}
