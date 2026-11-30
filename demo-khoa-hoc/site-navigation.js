(() => {
  const courses = new Set(['tin-hoc-thieu-nhi.html', 'luyen-thi-chung-chi.html', 'tin-hoc-van-phong.html']);
  const pages = new Set(['index.html', 'khoa-hoc.html', 'lich-thi.html', 'lien-he.html', 'hoc-vien.html', ...courses]);
  const filename = (url) => url.pathname.split('/').pop() || 'index.html';
  const currentPage = filename(location);
  const current = (file) => currentPage === file ? ' aria-current="page"' : '';

  class SiteNavigation extends HTMLElement {
    connectedCallback() {
      if (this.firstElementChild) return;
      this.innerHTML = `
        <header class="site-nav-header">
          <div class="site-nav-bar">
            <a class="site-nav-brand" href="index.html" aria-label="Tin học Thức Nguyễn Edu, Trang chủ">
              <img src="img/8332a25b54d3b014a63c3a02016741ec.svg" alt="" width="1016" height="303">
            </a>
            <button class="site-nav-toggle" type="button" aria-label="Menu chính" aria-controls="site-menu" aria-expanded="false">
              <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true"><path d="M4 7h16M4 12h16M4 17h16"/></svg>
            </button>
            <nav class="site-nav-links" id="site-menu" aria-label="Menu chính">
              <div class="site-nav-items">
                <a class="site-nav-link" href="index.html"${current('index.html')}>Trang chủ</a>
                <a class="site-nav-link" href="khoa-hoc.html"${current('khoa-hoc.html')}>Khóa học</a>
                <a class="site-nav-link" href="lich-thi.html"${current('lich-thi.html')}>Lịch thi</a>
                <a class="site-nav-link" href="lien-he.html"${current('lien-he.html')}>Liên hệ</a>
              </div>
              <a class="site-nav-register" href="hoc-vien.html"${current('hoc-vien.html')}>
                Đăng nhập học viên
                <span><svg viewBox="0 0 24 24" width="14" height="14" aria-hidden="true"><path d="M6 18 18 6M7 6h11v11"/></svg></span>
              </a>
            </nav>
          </div>
        </header>`;

      const menuButton = this.querySelector('.site-nav-toggle');
      const expanded = (button) => button.getAttribute('aria-expanded') === 'true';
      const showMenu = (open) => menuButton.setAttribute('aria-expanded', String(open));
      menuButton.addEventListener('click', () => showMenu(!expanded(menuButton)));
      this.addEventListener('click', event => {
        if (event.target.closest('a')) showMenu(false);
      });
      document.addEventListener('click', event => {
        if (!this.contains(event.target)) showMenu(false);
      });
      this.addEventListener('keydown', event => {
        if (event.key === 'Escape' && expanded(menuButton)) {
          showMenu(false);
          menuButton.focus();
        }
      });
      matchMedia('(max-width: 820px)').addEventListener('change', () => showMenu(false));
    }
  }
  customElements.define('tn-site-navigation', SiteNavigation);

  // The course templates replace their initial markup when mounted.
  const initialHash = location.hash;
  if (initialHash && document.querySelector('x-dc') &&
      performance.getEntriesByType('navigation')[0]?.type !== 'back_forward') {
    const alignAnchor = () => {
      const target = document.getElementById(initialHash.slice(1));
      if (!target?.closest('#dc-root')) return;
      observer.disconnect();
      requestAnimationFrame(() => {
        if (location.hash === initialHash) target.scrollIntoView({ behavior: 'instant' });
      });
    };
    const observer = new MutationObserver(alignAnchor);
    observer.observe(document.body, { childList: true, subtree: true });
    window.setTimeout(() => observer.disconnect(), 5000);
    alignAnchor();
  }

  // Cross-document View Transitions require HTTP(S). Keep the file preview animated too.
  if (location.protocol === 'file:' || !('CSSViewTransitionRule' in window)) {
    const root = document.documentElement;
    const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
    root.classList.add('site-route-fallback');
    window.addEventListener('pageshow', () => root.classList.remove('site-route-leaving'));
    document.addEventListener('click', (event) => {
      if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey ||
          event.shiftKey || event.altKey || reducedMotion.matches) return;
      const link = event.target.closest('a[href]');
      if (!link || link.hasAttribute('download') || (link.target && link.target !== '_self')) return;
      const destination = new URL(link.href);
      if (!pages.has(filename(destination)) || destination.pathname === location.pathname ||
          new URL('.', destination).href !== new URL('.', location.href).href) return;
      event.preventDefault();
      if (root.classList.contains('site-route-leaving')) return;
      root.classList.add('site-route-leaving');
      window.setTimeout(() => location.assign(destination.href), 115);
    });
  }
})();
