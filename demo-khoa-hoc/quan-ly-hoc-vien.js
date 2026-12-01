(() => {
  const get = id => document.getElementById(id);
  const courseNames = { basic: 'CNTT cơ bản', advanced: 'CNTT nâng cao', office: 'Tin học văn phòng' };
  const loginForm = get('login-form');
  const studentForm = get('student-form');
  const actionForm = get('action-form');
  const studentDialog = get('student-dialog');
  const actionDialog = get('action-dialog');
  const passwordDialog = get('password-dialog');
  const dialogs = [studentDialog, actionDialog, passwordDialog];
  const directory = get('students');
  let students = [];
  let editedUsername = null;
  let requestedAction = null;

  async function request(path, data) {
    if (location.protocol === 'file:') throw new Error('Hãy mở bản demo qua máy chủ để đăng nhập quản trị.');
    let response;
    try {
      response = await fetch('api/learning/admin/' + path, data === undefined ? {} : {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data),
      });
    } catch {
      throw new Error('Chưa kết nối được máy chủ. Anh chị thử lại nhé.');
    }
    const result = await response.json().catch(() => ({}));
    if (!response.ok) {
      throw Object.assign(new Error(result.message || 'Thao tác chưa thực hiện được.'), { status: response.status });
    }
    return result;
  }

  async function submit(form, operation) {
    const button = form.querySelector('[type="submit"]');
    if (button.disabled) return;
    const notice = form.querySelector('.notice');
    notice.textContent = '';
    button.disabled = true;
    try {
      await operation();
    } catch (error) {
      if (form !== loginForm && error.status === 401) showLogin(error.message);
      else notice.textContent = error.message;
    } finally {
      button.disabled = false;
    }
  }

  function showLogin(message = '') {
    students = [];
    directory.replaceChildren();
    dialogs.forEach(dialog => { if (dialog.open) dialog.close(); });
    get('loading').hidden = true;
    get('workspace').hidden = true;
    get('workspace-status').textContent = '';
    get('sign-in').hidden = false;
    get('login-status').textContent = message;
    loginForm.reset();
    loginForm.elements.username.focus();
  }

  function showWorkspace(result) {
    students = result.students;
    get('loading').hidden = true;
    get('sign-in').hidden = true;
    get('workspace').hidden = false;
    renderList();
  }

  function label(tag, text, className) {
    const element = document.createElement(tag);
    element.textContent = text;
    if (className) element.className = className;
    return element;
  }

  function rowButton(text, username, action) {
    const button = label('button', text);
    button.type = 'button';
    button.setAttribute('aria-label', text + ' · ' + username);
    button.addEventListener('click', action);
    return button;
  }

  function row(student) {
    const { username, name, courses, locked, expired, expiresOn, test } = student;
    const item = label('li', '', 'student');
    const identity = label('div', '', 'identity');
    identity.append(label('strong', name || username));
    if (name) identity.append(label('span', username));
    if (test) identity.append(label('span', 'Tài khoản thử'));
    if (expiresOn) identity.append(label('span', 'Dùng đến ' + expiresOn.split('-').reverse().join('/')));
    const actions = label('div', '', 'actions');
    actions.append(
      rowButton('Chỉnh sửa', username, () => showEditor(student)),
      rowButton('Đặt lại mật khẩu', username, () => confirmAction(student, 'reset')),
      rowButton(locked ? 'Mở khóa' : 'Khóa', username, () => confirmAction(student, 'lock')),
    );
    if (test) actions.append(rowButton('Xóa tài khoản thử', username, () => confirmAction(student, 'delete-test')));
    item.append(
      identity,
      label('span', courses.map(course => courseNames[course]).join(' · ') || 'Chưa cấp khóa', 'course-summary'),
      label('span', locked ? 'Đã khóa' : expired ? 'Hết hạn' : 'Đang hoạt động', locked || expired ? 'status locked' : 'status'),
      actions,
    );
    return item;
  }

  function normalize(value) {
    return value.toLocaleLowerCase('vi').normalize('NFD').replace(/\p{M}/gu, '').replace(/đ/g, 'd');
  }

  function renderList() {
    const query = normalize(get('search').value.trim());
    const course = get('filter-course').value;
    const status = get('filter-status').value;
    const matching = students.filter(student =>
      normalize(student.name + ' ' + student.username).includes(query) &&
      (!course || student.courses.includes(course)) &&
      (!status || status === (student.locked ? 'locked' : student.expired ? 'expired' : 'active')),
    ).sort((a, b) => (a.name || a.username).localeCompare(b.name || b.username, 'vi'));
    get('results').textContent = matching.length + ' / ' + students.length + ' tài khoản';
    get('empty').hidden = matching.length > 0;
    get('empty').textContent = students.length ? 'Không tìm thấy học viên phù hợp.' : 'Chưa có tài khoản học viên.';
    directory.replaceChildren(...matching.map(row));
  }

  function saveResult(result, message) {
    const updated = result.account;
    students = students.filter(student => student.username !== updated.username);
    students.push(updated);
    renderList();
    get('workspace-status').textContent = message;

    if (result.password) {
      get('password-username').textContent = updated.username;
      get('generated-password').value = result.password;
      get('copy-status').textContent = '';
      passwordDialog.showModal();
      get('generated-password').focus();
      get('generated-password').select();
    } else {
      get('workspace-status').setAttribute('tabindex', '-1');
      get('workspace-status').focus();
    }
  }

  function showEditor(student) {
    editedUsername = student?.username || null;
    studentForm.reset();
    studentForm.querySelector('.notice').textContent = '';
    get('editor-title').textContent = student ? 'Chỉnh sửa tài khoản' : 'Cấp tài khoản';
    studentForm.elements.name.value = student?.name || '';
    studentForm.elements.username.value = student?.username || '';
    studentForm.elements.username.readOnly = Boolean(student);
    studentForm.elements.expiresOn.value = student?.expiresOn || '';
    get('test-option').hidden = Boolean(student);
    get('username-help').hidden = Boolean(student);
    for (const box of studentForm.querySelectorAll('[name="courses"]')) {
      box.checked = Boolean(student?.courses.includes(box.value));
    }
    studentDialog.showModal();
    studentForm.elements.name.focus();
  }

  function confirmAction(student, action) {
    requestedAction = { action, username: student.username };
    if (action === 'lock') requestedAction.locked = !student.locked;
    const title = action === 'reset' ? 'Đặt lại mật khẩu' : action === 'delete-test' ? 'Xóa tài khoản thử' :
      student.locked ? 'Mở khóa tài khoản' : 'Khóa tài khoản';
    get('action-title').textContent = title;
    get('action-submit').textContent = title;
    const displayName = student.name || student.username;
    get('action-description').textContent = action === 'delete-test'
      ? 'Xóa tài khoản thử ' + displayName + '? Tài khoản sẽ mất quyền mở tài liệu.'
      : action === 'reset'
      ? 'Tạo mật khẩu tạm mới cho ' + displayName + '. Mật khẩu và phiên đăng nhập cũ sẽ hết hiệu lực.'
      : student.locked
        ? displayName + ' sẽ có thể đăng nhập lại bằng mật khẩu hiện tại.'
        : displayName + ' sẽ bị đăng xuất và không thể mở tài liệu cho đến khi được mở khóa.';
    actionForm.querySelector('.notice').textContent = '';
    actionDialog.showModal();
    actionForm.querySelector('[data-close]').focus();
  }

  loginForm.addEventListener('submit', event => {
    event.preventDefault();
    const username = loginForm.elements.username.value.trim().toLowerCase();
    const password = loginForm.elements.password.value;
    loginForm.elements.password.value = '';
    void submit(loginForm, async () => {
      await request('login', { username, password });
      showWorkspace(await request('accounts'));
      get('page-title').focus();
    });
  });

  get('create').addEventListener('click', () => showEditor());
  for (const id of ['search', 'filter-course', 'filter-status']) get(id).addEventListener('input', renderList);

  studentForm.addEventListener('submit', event => {
    event.preventDefault();
    const data = new FormData(studentForm);
    const courses = data.getAll('courses');
    void submit(studentForm, async () => {
      if (!editedUsername && !courses.length) throw new Error('Chọn ít nhất một khóa cho học viên.');
      const result = await request('accounts', {
        action: editedUsername ? 'update' : 'add',
        name: data.get('name').trim(),
        username: editedUsername || data.get('username').trim(),
        courses,
        expiresOn: data.get('expiresOn'),
        test: data.has('test'),
      });
      studentDialog.close();
      saveResult(result, editedUsername ? 'Đã cập nhật tài khoản.' : 'Đã cấp tài khoản học viên.');
    });
  });

  actionForm.addEventListener('submit', event => {
    event.preventDefault();
    void submit(actionForm, async () => {
      const result = await request('accounts', requestedAction);
      actionDialog.close();
      if (requestedAction.action === 'delete-test') {
        students = students.filter(student => student.username !== requestedAction.username);
        renderList();
        get('workspace-status').textContent = 'Đã xóa tài khoản thử.';
        return;
      }
      saveResult(result, result.password ? 'Đã đặt lại mật khẩu.' :
        result.account.locked ? 'Đã khóa tài khoản.' : 'Đã mở khóa tài khoản.');
    });
  });

  for (const dialog of dialogs) {
    dialog.querySelector('[data-close]').addEventListener('click', () => {
      if (!dialog.querySelector('[type="submit"]:disabled')) dialog.close();
    });
    dialog.addEventListener('cancel', event => {
      if (dialog.querySelector('[type="submit"]:disabled')) event.preventDefault();
    });
  }
  passwordDialog.addEventListener('close', () => {
    get('generated-password').value = '';
    get('password-username').textContent = '';
    get('workspace-status').setAttribute('tabindex', '-1');
    if (!get('workspace').hidden) get('workspace-status').focus();
  });
  get('copy-password').addEventListener('click', async () => {
    const input = get('generated-password');
    try {
      await navigator.clipboard.writeText('Tên đăng nhập: ' + get('password-username').textContent +
        '\nMật khẩu tạm: ' + input.value);
      get('copy-status').textContent = 'Đã sao chép thông tin.';
    } catch {
      input.focus();
      input.select();
      get('copy-status').textContent = 'Anh chị có thể sao chép mật khẩu đã được chọn.';
    }
  });

  get('logout').addEventListener('click', async event => {
    const button = event.currentTarget;
    button.disabled = true;
    try {
      await request('logout', {});
      showLogin();
    } catch (error) {
      get('workspace-status').textContent = error.message;
    } finally {
      button.disabled = false;
    }
  });

  request('accounts')
    .then(showWorkspace)
    .catch(error => showLogin(error.status === 401 ? '' : error.message));
})();
