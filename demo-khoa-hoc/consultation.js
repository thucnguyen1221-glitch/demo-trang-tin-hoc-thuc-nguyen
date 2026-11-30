(() => {
  const pending = new Map();

  window.sendDemoConsultation = async (form, fields) => {
    if (form.getAttribute('aria-busy') === 'true') return false;

    const data = Object.fromEntries(Object.entries(fields).map(([key, value]) => [key, value.trim()]));
    if (!data.name) throw Error('Anh chị nhập họ tên giúp thầy nhé.');
    if (!/^\d{9,11}$/.test(data.phone.replace(/\D/g, ''))) throw Error('Số điện thoại cần 9 đến 11 chữ số.');
    if (!/^https?:$/.test(location.protocol)) {
      throw Error('Anh chị mở trang qua máy chủ demo để gửi đăng ký hoặc nhắn Zalo cho thầy.');
    }

    const key = JSON.stringify(data);
    if (!pending.has(key)) pending.set(key, crypto.randomUUID());

    const button = form.querySelector('[type="submit"]');
    form.setAttribute('aria-busy', 'true');
    button.disabled = true;
    try {
      const response = await fetch('api/consultation', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...data, id: pending.get(key) }),
      }).catch(() => { throw Error('Chưa kết nối được máy chủ. Anh chị thử lại giúp thầy nhé.'); });
      const result = await response.json().catch(() => null);
      if (!response.ok || result?.saved !== true) throw Error(result?.message || 'Chưa gửi được đăng ký.');
      pending.delete(key);
      return true;
    } finally {
      form.removeAttribute('aria-busy');
      button.disabled = false;
    }
  };
})();
