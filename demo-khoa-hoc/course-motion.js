(() => {
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

  function initCourseMotion(stage) {
    const video = stage.querySelector('.course-background');
    video.muted = true;
    video.addEventListener('playing', () => { video.dataset.ready = ''; });

    function syncPlayback() {
      if (reducedMotion.matches) video.pause();
      else video.play().catch(() => {});
    }

    reducedMotion.addEventListener('change', syncPlayback);
    syncPlayback();
  }

  function init() {
    const stage = document.querySelector('.course-stage');
    if (!stage || stage.closest('x-dc')) return false;
    initCourseMotion(stage);
    return true;
  }

  if (!init()) {
    const observer = new MutationObserver(() => {
      if (init()) observer.disconnect();
    });
    observer.observe(document.body, { childList: true, subtree: true });
  }
})();
