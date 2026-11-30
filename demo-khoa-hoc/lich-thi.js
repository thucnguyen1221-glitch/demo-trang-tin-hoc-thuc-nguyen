(() => {
  if (location.protocol === 'file:') return;
  const status = document.querySelector('#exam-status');
  const card = document.querySelector('#exam-notice');
  const title = document.querySelector('#exam-notice-title');
  const examDate = document.querySelector('#exam-date');
  const online = document.querySelector('#exam-deadline-online');
  const inPerson = document.querySelector('#exam-deadline-in-person');
  const link = document.querySelector('#exam-notice-link');

  function showDeadline(element, value) {
    element.querySelector('strong').textContent = value || '';
    element.hidden = !value;
  }

  async function updateSchedule() {
    try {
      const response = await fetch('/api/exam-schedule');
      if (!response.ok) throw new Error();
      const { unavailable, upcoming, latest, stale } = await response.json();
      if (unavailable) throw new Error();
      const notice = upcoming || latest;
      const date = notice.date.split('-').reverse().join('/');
      status.textContent = stale
        ? 'Đang hiển thị dữ liệu từ lần kiểm tra thành công gần nhất.'
        : upcoming ? 'Đợt thi sắp tới gần nhất theo thông báo của trường.'
          : 'Chưa thấy đợt thi sắp tới trên danh sách của trường.';
      title.textContent = upcoming ? 'Ngày thi sắp tới' : 'Đợt thi đã qua gần nhất';
      examDate.dateTime = notice.date;
      examDate.textContent = date;
      showDeadline(online, notice.online);
      showDeadline(inPerson, notice.inPerson);
      link.href = notice.url;
      card.hidden = false;
    } catch {
      status.textContent = 'Chưa tải được lịch tự động. Vui lòng xem danh sách thông báo của trường.';
    }
  }

  updateSchedule();
  setInterval(() => { if (!document.hidden) updateSchedule(); }, 60 * 60 * 1000);
})();
