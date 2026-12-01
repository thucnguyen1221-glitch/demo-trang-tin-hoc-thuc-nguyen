import { adviceContacts, adviceTopics, findAdvice } from './advice-faq.js';

const chat = document.createElement('div');
chat.className = 'advice-chat';
chat.innerHTML = `
  <button class="advice-trigger" type="button" aria-haspopup="dialog" aria-expanded="false" aria-controls="advice-dialog">Hỏi về khóa học</button>
  <dialog id="advice-dialog" class="advice-dialog" aria-labelledby="advice-title">
    <div class="advice-header">
      <h2 id="advice-title">Tư vấn khóa học</h2>
      <button class="advice-close" type="button" aria-label="Đóng tư vấn" autofocus>×</button>
    </div>
    <div class="advice-body">
      <p class="advice-intro">Anh chị muốn hỏi về khóa học, lịch thi hay đường đến lớp?</p>
      <div class="advice-topics" aria-label="Câu hỏi gợi ý"></div>
      <div class="advice-messages" role="log" aria-label="Trò chuyện tư vấn"></div>
    </div>
    <div class="advice-footer">
      <form class="advice-form">
        <label class="advice-ai-choice" hidden><input type="checkbox"> Gửi câu hỏi cho Google Gemini để AI trả lời</label>
        <p class="advice-note" id="advice-note">Anh chị vui lòng giữ riêng thông tin cá nhân.</p>
        <div class="advice-input">
          <input type="text" name="question" aria-label="Câu hỏi tư vấn" aria-describedby="advice-note" placeholder="Nhập câu hỏi…" maxlength="400" autocomplete="off" required>
          <button type="submit">Gửi</button>
        </div>
      </form>
      <div class="advice-contact">
        <a href="${adviceContacts.registration}">Đăng ký tư vấn</a>
        <a href="${adviceContacts.zalo}" target="_blank" rel="noopener">Nhắn Zalo cho thầy Thức</a>
      </div>
    </div>
  </dialog>`;

const trigger = chat.querySelector('.advice-trigger');
const dialog = chat.querySelector('dialog');
const topics = chat.querySelector('.advice-topics');
const body = chat.querySelector('.advice-body');
const messages = chat.querySelector('.advice-messages');
const form = chat.querySelector('form');
const questionInput = form.elements.question;
const send = form.querySelector('[type="submit"]');
const choice = form.querySelector('.advice-ai-choice');
const useAi = choice.querySelector('input');
let pending = false;

choice.hidden = document.getElementById('site-advice-script')?.dataset.ai !== 'true';
if (choice.hidden) chat.querySelector('.advice-note').textContent = 'Trả lời theo thông tin khóa học đã có. Anh chị vui lòng giữ riêng thông tin cá nhân.';

function addMessage(kind, text, link) {
  const bubble = document.createElement('div');
  bubble.className = 'advice-message advice-message-' + kind;
  const paragraph = document.createElement('p');
  paragraph.textContent = text;
  bubble.append(paragraph);
  if (link) {
    const anchor = document.createElement('a');
    [anchor.textContent, anchor.href] = link;
    bubble.append(anchor);
  }
  messages.append(bubble);
  body.scrollTop = body.scrollHeight;
  return bubble;
}

function showTopic(topic) {
  addMessage('question', topic.label);
  addMessage('answer', topic.answer, topic.link);
}

for (const topic of adviceTopics) {
  const button = document.createElement('button');
  button.type = 'button';
  button.textContent = topic.label;
  button.addEventListener('click', () => { if (!pending) showTopic(topic); });
  topics.append(button);
}

trigger.addEventListener('click', () => {
  dialog.showModal();
  trigger.setAttribute('aria-expanded', 'true');
});
chat.querySelector('.advice-close').addEventListener('click', () => dialog.close());
dialog.addEventListener('close', () => {
  trigger.setAttribute('aria-expanded', 'false');
  trigger.focus();
});

form.addEventListener('submit', async event => {
  event.preventDefault();
  const question = questionInput.value.trim();
  if (!question || pending) return;
  questionInput.value = '';
  addMessage('question', question);
  const { answer, link } = findAdvice(question);
  if (!useAi.checked) {
    addMessage('answer', answer, link);
    questionInput.focus();
    return;
  }

  pending = true;
  send.disabled = true;
  const loading = addMessage('answer', 'Đang hỏi AI…');
  try {
    const response = await fetch('/api/advice-chat', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ question }),
      signal: AbortSignal.timeout(10000),
    });
    const result = await response.json();
    if (response.status === 400 && result.message) addMessage('answer', result.message);
    else if (response.ok && result.ai === true && result.answer) addMessage('answer', result.answer, link);
    else addMessage('answer', 'AI tạm thời chưa trả lời. ' + answer, link);
  } catch {
    addMessage('answer', 'AI tạm thời chưa trả lời. ' + answer, link);
  } finally {
    loading.remove();
    pending = false;
    send.disabled = false;
    if (dialog.open && document.activeElement === document.body) questionInput.focus();
  }
});

document.body.append(chat);
