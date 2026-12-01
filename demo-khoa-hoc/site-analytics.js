(() => {
  const id = document.currentScript.dataset.measurementId;
  const storageKey = 'tnedu-analytics-choice';
  let enabled = false;
  function preference() {
    try { return localStorage.getItem(storageKey); } catch { return null; }
  }
  function track(name) {
    if (enabled) window.gtag('event', name);
  }
  function enable() {
    if (enabled) return;
    enabled = true;
    window.dataLayer = window.dataLayer || [];
    window.gtag = function () { window.dataLayer.push(arguments); };
    window.gtag('js', new Date());
    window.gtag('config', id, { send_page_view: false, page_location: location.origin + location.pathname });
    window.gtag('event', 'page_view', { page_location: location.origin + location.pathname });
    const script = document.createElement('script');
    script.async = true;
    script.src = 'https://www.googletagmanager.com/gtag/js?id=' + encodeURIComponent(id);
    document.head.append(script);
  }
  document.addEventListener('click', event => {
    const url = event.target.closest?.('a[href]')?.href;
    if (url?.startsWith('tel:')) track('click_phone');
    if (url?.startsWith('https://zalo.me/')) track('click_zalo');
  });
  window.addEventListener('consultation:saved', () => track('generate_lead'));
  const saved = preference();
  if (saved === 'yes') enable();
  if (saved !== null && location.pathname !== '/chinh-sach.html') return;
  const group = document.createElement('aside');
  group.className = 'analytics-choice';
  const message = document.createElement('p');
  message.textContent = 'Cho phép đo số lượt xem, bấm liên hệ và gửi tư vấn bằng Google Analytics?';
  group.append(message);
  for (const [value, label] of [['yes', 'Đồng ý'], ['no', 'Từ chối']]) {
    const button = document.createElement('button');
    button.type = 'button';
    button.textContent = label;
    button.addEventListener('click', () => {
      if (value === 'no' && enabled) {
        window['ga-disable-' + id] = true;
        enabled = false;
      }
      try { localStorage.setItem(storageKey, value); } catch { /* Choice applies on this page. */ }
      if (value === 'yes') {
        window['ga-disable-' + id] = false;
        enable();
      }
      group.remove();
    });
    group.append(button);
  }
  document.body.append(group);
})();
