(() => {
  const form = document.querySelector('#student-login');
  const library = document.querySelector('#student-library');
  const status = document.querySelector('#student-status');
  const cards = [...library.querySelectorAll('[data-course]')];
  const requestedBasic = new URLSearchParams(location.search).get('quyen') === 'co-ban';

  function request(path, payload) {
    const options = payload && {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    };
    return fetch('/api/learning/' + path, options);
  }

  function showLogin() {
    form.hidden = false;
    library.hidden = true;
    status.textContent = requestedBasic ? 'Đăng nhập bằng tài khoản được cấp quyền CNTT Cơ bản để mở bộ ôn thi.' : '';
  }

  async function showSession() {
    const response = await request('session');
    if (response.status === 401) return showLogin();
    if (!response.ok) throw new Error('Chưa kết nối được máy chủ tài liệu.');
    const { courses } = await response.json();
    form.hidden = true;
    library.hidden = false;
    cards.forEach(card => { card.hidden = !courses.includes(card.dataset.course); });
    status.textContent = requestedBasic && !courses.includes('basic')
      ? 'Tài khoản chưa được cấp quyền CNTT Cơ bản.'
      : courses.length ? '' : 'Tài khoản chưa được cấp quyền khóa nào.';
  }

  async function run(button, action) {
    button.disabled = true;
    status.textContent = '';
    try {
      await action();
    } catch (error) {
      status.textContent = error.message || 'Có lỗi khi mở tài liệu.';
    } finally {
      button.disabled = false;
    }
  }

  form.addEventListener('submit', event => {
    event.preventDefault();
    const payload = Object.fromEntries(new FormData(form));
    form.elements.password.value = '';
    run(event.submitter, async () => {
      const response = await request('login', payload);
      if (!response.ok) throw new Error((await response.json()).message || 'Không thể đăng nhập.');
      await showSession();
    });
  });

  document.querySelector('#student-logout').addEventListener('click', event => run(event.currentTarget, async () => {
    if (!(await request('logout', {})).ok) throw new Error('Chưa thể đăng xuất. Hãy thử lại.');
    showLogin();
  }));

  cards.forEach(card => {
    const button = card.querySelector('button');
    button.addEventListener('click', () => run(button, async () => {
      const course = card.dataset.course;
      const response = await request(course);
      if (response.status === 401) {
        showLogin();
        status.textContent = 'Phiên đăng nhập đã hết. Vui lòng đăng nhập lại.';
        return;
      }
      if (!response.ok) throw new Error((await response.json()).message || 'Không thể tải tài liệu.');
      const material = await response.json();
      const heading = card.querySelector('h2').textContent;
      const exercises = material.questions
        ? material.questions.flatMap(([question, options], index) => [String(index + 1) + '. ' + question, ...options.map(option => '   • ' + option), ''])
        : [material.title, material.instructions, '', ...material.rows.map(row => row.join(' · ')), '', 'Tính tổng chi, chi trung bình và khoản chi cao nhất.', ''];
      const contents = [heading, '', ...exercises, ...material.guide].join('\n');
      const url = URL.createObjectURL(new Blob([contents], { type: 'text/plain;charset=utf-8' }));
      const link = document.createElement('a');
      link.href = url;
      link.download = { basic: 'bai-tap-cntt-co-ban.txt', advanced: 'bai-tap-cntt-nang-cao.txt', office: 'bai-tap-van-phong.txt' }[course];
      link.click();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
    }));
  });

  if (location.protocol === 'file:') {
    status.textContent = 'Hãy mở trang này qua máy chủ demo để đăng nhập.';
  } else {
    showSession().catch(error => {
      showLogin();
      status.textContent = error.message;
    });
  }
})();
