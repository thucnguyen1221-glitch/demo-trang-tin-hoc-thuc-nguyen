(() => {
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const smallScreen = window.matchMedia('(max-width: 760px)');

  function initCourseMotion(stage) {
    const video = stage.querySelector('.course-background');
    if (!video) return;
    video.muted = true;
    let onScreen = false;

    function syncPlayback() {
      if (!onScreen || document.hidden || reducedMotion.matches || smallScreen.matches || navigator.connection?.saveData) {
        video.pause();
        return;
      }
      if (!video.hasAttribute('src')) video.src = video.dataset.src;
      video.play().catch(() => {});
    }

    const observer = new IntersectionObserver(([entry]) => {
      onScreen = entry.isIntersecting;
      syncPlayback();
    });
    observer.observe(stage);
    reducedMotion.addEventListener('change', syncPlayback);
    smallScreen.addEventListener('change', syncPlayback);
    document.addEventListener('visibilitychange', syncPlayback);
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
