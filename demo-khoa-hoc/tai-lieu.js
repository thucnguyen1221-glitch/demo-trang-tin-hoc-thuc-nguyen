(() => {
  function makeQuestion([question, options], index, name) {
    const group = document.createElement('fieldset');
    const title = document.createElement('legend');
    title.textContent = (index + 1) + '. ' + question;
    group.append(title);
    options.forEach((option, ordinal) => {
      const label = document.createElement('label');
      const input = document.createElement('input');
      input.type = 'radio';
      input.name = name;
      input.value = ordinal;
      input.required = true;
      label.append(input, option);
      group.append(label);
    });
    const feedback = document.createElement('p');
    feedback.className = 'quiz-feedback';
    group.append(feedback);
    return { group, feedback, name };
  }

  function initQuiz(form, questions) {
    const level = form.dataset.quiz;
    const items = questions.map((question, index) => makeQuestion(question, index, level + '-' + index));
    const result = form.querySelector('.tool-result');
    form.querySelector('.quiz-questions').replaceChildren(...items.map(item => item.group));

    function clearGrade() {
      result.textContent = '';
      items.forEach(({ group, feedback }) => {
        delete group.dataset.mark;
        feedback.textContent = '';
      });
    }

    form.addEventListener('submit', event => {
      event.preventDefault();
      const answers = new FormData(form);
      let score = 0;
      items.forEach(({ group, feedback, name }, index) => {
        const [, options, expected] = questions[index];
        const correct = answers.get(name) === String(expected);
        if (correct) score++;
        group.dataset.mark = correct ? 'correct' : 'incorrect';
        feedback.textContent = correct ? 'Đúng.' : 'Đáp án đúng là ' + options[expected] + '.';
      });
      result.textContent = 'Đúng ' + score + ' / ' + questions.length + ' câu.';
    });
    form.addEventListener('change', clearGrade);
    form.addEventListener('reset', clearGrade);
  }

  function parseAmount(value) {
    const text = value.trim();
    if (/^\d+$/.test(text)) return Number(text);
    if (/^\d{1,3}([., ])\d{3}(?:\1\d{3})*$/.test(text)) return Number(text.replace(/[., ]/g, ''));
    return NaN;
  }

  function initOffice(form, rows) {
    const fields = [...form.querySelectorAll('input')];
    const amounts = rows.map(([, , amount]) => amount);
    const total = amounts.reduce((sum, amount) => sum + amount, 0);
    const answers = { total, average: total / amounts.length, maximum: Math.max(...amounts) };
    const format = new Intl.NumberFormat('vi-VN');
    const table = form.querySelector('tbody');
    for (const [address, name, amount] of rows) {
      const row = table.insertRow();
      const cellHeading = document.createElement('th');
      cellHeading.scope = 'row';
      cellHeading.textContent = address;
      row.append(cellHeading);
      row.insertCell().textContent = name;
      row.insertCell().textContent = format.format(amount);
    }
    const result = form.querySelector('.tool-result');
    function clearGrade() {
      fields.forEach(field => {
        delete field.dataset.mark;
        field.removeAttribute('aria-invalid');
      });
      result.textContent = '';
    }
    form.addEventListener('submit', event => {
      event.preventDefault();
      const checks = fields.map(field => {
        const correct = parseAmount(field.value) === answers[field.name];
        field.dataset.mark = correct ? 'correct' : 'incorrect';
        field.setAttribute('aria-invalid', String(!correct));
        return correct;
      });
      const score = checks.filter(Boolean).length;
      result.textContent = 'Đúng ' + score + ' / ' + fields.length + ' kết quả.' +
        (score === fields.length ? '' : ' Các ô cần xem lại được đánh dấu.');
    });
    form.addEventListener('input', clearGrade);
    form.addEventListener('reset', clearGrade);
  }

  function initAccess() {
    const cards = [...document.querySelectorAll('[data-course]')];
    const dialog = document.querySelector('.learning-dialog');
    const login = dialog.querySelector('form');
    const loginStatus = login.querySelector('.tool-result');
    const access = document.querySelector('.learning-access');
    const quizTemplate = document.querySelector('#quiz-template');
    const officeTemplate = document.querySelector('#office-template');
    let selected;
    let accessVersion = 0;

    async function call(path, data) {
      const response = await fetch('/api/learning/' + path, data === undefined ? undefined : {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data)
      });
      return { status: response.status, data: await response.json() };
    }

    function closeMaterial(card) {
      card.querySelector('.course-material').replaceChildren();
      card.querySelector('.course-open').textContent = 'Mở tệp học';
      card.querySelector('.tool-result').textContent = '';
    }

    function renderMaterial(card, data) {
      const level = card.dataset.course;
      const office = level === 'office';
      const form = (office ? officeTemplate : quizTemplate).content.firstElementChild.cloneNode(true);
      if (office) {
        form.querySelector('h3').textContent = data.title;
        form.querySelector('.tool-intro').textContent = data.instructions;
        initOffice(form, data.rows);
      } else {
        form.dataset.quiz = level;
        form.querySelector('h3').textContent = 'Trắc nghiệm CNTT ' + (level === 'basic' ? 'cơ bản' : 'nâng cao');
        initQuiz(form, data.questions);
      }
      const area = card.querySelector('.course-material');
      area.replaceChildren(form);
      if (data.guide.length) {
        const guide = document.createElement('details');
        const summary = document.createElement('summary');
        const list = document.createElement('ol');
        guide.className = 'learning-guide';
        summary.textContent = level === 'basic' ? 'Bài thực hành Word' : 'Bài thực hành theo chủ đề';
        data.guide.forEach(line => {
          const item = document.createElement('li');
          item.textContent = line;
          list.append(item);
        });
        guide.append(summary, list);
        area.append(guide);
      }
      if (data.files?.length) {
        const list = document.createElement('ul');
        list.className = 'tool-downloads';
        for (const file of data.files) {
          const item = document.createElement('li');
          const link = document.createElement('a');
          link.href = file.url;
          link.textContent = file.label;
          item.append(link);
          list.append(item);
        }
        area.append(list);
      }
      card.querySelector('.course-open').textContent = 'Đóng tệp học';
    }

    async function openMaterial(card) {
      const button = card.querySelector('.course-open');
      if (card.querySelector('.course-material').hasChildNodes()) return closeMaterial(card);
      const status = card.querySelector('.tool-result');
      status.textContent = '';
      if (location.protocol === 'file:') {
        const link = document.createElement('a');
        const page = location.pathname.split('/').pop();
        const section = card.closest('section[id]');
        link.href = 'http://127.0.0.1:8787/' + page + '#' + section.id;
        link.textContent = 'Mở bản demo có đăng nhập';
        status.append(link);
        return;
      }
      const version = accessVersion;
      button.disabled = true;
      try {
        const response = await call(card.dataset.course);
        if (version !== accessVersion) return;
        if (response.status === 200) {
          access.hidden = false;
          renderMaterial(card, response.data);
        } else if (response.status === 401 && !dialog.open) {
          const wasSignedIn = !access.hidden;
          if (wasSignedIn) {
            access.hidden = true;
            accessVersion++;
            cards.forEach(closeMaterial);
          }
          selected = card;
          login.reset();
          loginStatus.textContent = '';
          dialog.showModal();
        } else if (response.status === 428) {
          const link = document.createElement('a');
          link.href = 'hoc-vien.html';
          link.textContent = 'Đổi mật khẩu tạm để mở tài liệu';
          status.replaceChildren(link);
        } else if (response.status !== 401) {
          if (response.status === 403) access.hidden = false;
          status.textContent = response.data.message || 'Không thể mở tệp học.';
        }
      } catch {
        status.textContent = 'Chưa kết nối được máy chủ tài liệu.';
      } finally {
        button.disabled = false;
      }
    }

    login.addEventListener('submit', async event => {
      event.preventDefault();
      const submit = login.querySelector('[type=submit]');
      const card = selected;
      loginStatus.textContent = '';
      submit.disabled = true;
      try {
        const response = await call('login', Object.fromEntries(new FormData(login)));
        login.elements.password.value = '';
        if (response.status === 200) {
          if (response.data.mustChangePassword) {
            location.href = 'hoc-vien.html';
            return;
          }
          access.hidden = false;
          if (dialog.open) dialog.close();
          openMaterial(card);
        } else {
          loginStatus.textContent = response.data.message || 'Không thể đăng nhập.';
          login.elements.password.focus();
        }
      } catch {
        loginStatus.textContent = 'Chưa kết nối được máy chủ tài liệu.';
      } finally {
        submit.disabled = false;
      }
    });
    dialog.querySelector('.login-close').addEventListener('click', () => dialog.close());
    dialog.addEventListener('close', () => { login.elements.password.value = ''; });
    cards.forEach(card => card.querySelector('.course-open').addEventListener('click', () => openMaterial(card)));
    access.querySelector('.learning-logout').addEventListener('click', async event => {
      const button = event.currentTarget;
      button.disabled = true;
      try {
        if ((await call('logout', {})).status !== 200) throw new Error();
        accessVersion++;
        cards.forEach(closeMaterial);
        access.hidden = true;
      } catch {
        cards[0].querySelector('.tool-result').textContent = 'Chưa thể đăng xuất. Hãy thử lại.';
      } finally {
        button.disabled = false;
      }
    });
  }

  function init() {
    const materials = document.querySelector('.course-learning');
    if (!materials || materials.closest('x-dc')) return false;
    const typing = materials.querySelector('.learning-typing');
    if (typing) {
      const openTyping = () => {
        if (location.hash === '#luyen-go') typing.open = true;
      };
      window.addEventListener('hashchange', openTyping);
      openTyping();
    } else {
      initAccess();
    }
    return true;
  }

  if (!init()) {
    const observer = new MutationObserver(() => {
      if (init()) observer.disconnect();
    });
    observer.observe(document.body, { childList: true, subtree: true });
  }
})();
