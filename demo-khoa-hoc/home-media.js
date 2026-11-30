(() => {
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const examSessions = {
    '09': [{ date: '2026-09-12', count: 25 }, { date: '2026-09-26', count: 10 }],
    '10': [{ date: '2026-10-10', count: 9 }],
    '11': [{ date: '2026-11-07', count: 24 }]
  };

  function initHeroTilt(art) {
    art.addEventListener('pointermove', event => {
      if (event.pointerType !== 'mouse' || reducedMotion.matches) return;
      const bounds = art.getBoundingClientRect();
      const horizontal = (event.clientX - bounds.left) / bounds.width - .5;
      const vertical = (event.clientY - bounds.top) / bounds.height - .5;
      art.style.setProperty('--art-tilt-x', (7 - vertical * 18).toFixed(1) + 'deg');
      art.style.setProperty('--art-tilt-y', (-12 + horizontal * 24).toFixed(1) + 'deg');
    });
    art.addEventListener('pointerleave', () => {
      art.style.removeProperty('--art-tilt-x');
      art.style.removeProperty('--art-tilt-y');
    });
  }

  function useArrowKeys(element, onStep) {
    element.addEventListener('keydown', event => {
      if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
      event.preventDefault();
      onStep(event.key === 'ArrowRight' ? 1 : -1);
    });
  }

  function initClassReel(gallery) {
    const track = gallery.querySelector('.class-reel-track');
    const photos = [...track.querySelectorAll('.class-reel-photo')];
    const previous = gallery.querySelector('[data-step="-1"]');
    const next = gallery.querySelector('[data-step="1"]');
    const count = photos.length;
    const half = count / 2;
    const wrap = (value) => ((value % count) + count) % count;
    const distanceFrom = (index, center) => wrap(index - center + half) - half;
    let active = -1;
    let position = 0;
    let target = null;
    let frame = 0;
    let lastFrame = 0;
    let gesture = null;
    let suppressClick = false;
    let inView = false;
    let autoPlaying = false;
    let resumeAt = 0;
    let resumeTimer = 0;

    function draw() {
      const current = wrap(Math.round(position));
      const changed = current !== active;
      active = current;
      photos.forEach((photo, index) => {
        const offset = distanceFrom(index, position);
        const depth = Math.abs(offset);
        photo.style.setProperty('--offset', (offset * (1 - depth * .037)).toFixed(4));
        photo.style.setProperty('--arc', (depth * depth * 10).toFixed(2) + 'px');
        photo.style.setProperty('--depth', (-(Math.hypot(depth, .32) - .32) * 128).toFixed(2) + 'px');
        photo.style.setProperty('--yaw', (-offset * 14).toFixed(2) + 'deg');
        photo.style.opacity = String(Math.min(1 - depth * .15, (half - depth) ** 1.25));
        photo.style.zIndex = String(100 - Math.round(depth * 30));
        if (changed) {
          photo.dataset.position = String(distanceFrom(index, active));
          photo.setAttribute('aria-current', String(index === active));
        }
      });
    }

    function requestFrame() {
      if (!frame) frame = requestAnimationFrame(animate);
    }

    function animate(time) {
      frame = 0;
      const elapsed = lastFrame ? Math.min(time - lastFrame, 40) : 0;
      lastFrame = time;
      if (gesture?.dragging) {
        position = gesture.position;
      } else if (target !== null) {
        const gap = target - position;
        if (reducedMotion.matches || Math.abs(gap) < .002) {
          position = wrap(target);
          target = null;
        } else {
          position += gap * (1 - Math.exp(-elapsed / 104));
        }
      } else if (autoPlaying) {
        position = wrap(position + elapsed / 3100);
      }
      draw();
      if (!gesture?.dragging && (target !== null || autoPlaying)) requestFrame();
      else lastFrame = 0;
    }

    function updatePlayback() {
      clearTimeout(resumeTimer);
      autoPlaying = false;
      const focus = document.activeElement;
      if (!inView || gesture || reducedMotion.matches || document.hidden ||
          (gallery.contains(focus) && focus.matches(':focus-visible'))) return;
      const remaining = resumeAt - performance.now();
      if (remaining > 0) {
        resumeTimer = window.setTimeout(updatePlayback, remaining);
        return;
      }
      autoPlaying = true;
      requestFrame();
    }

    function show(index) {
      target = index;
      resumeAt = performance.now() + 1800;
      updatePlayback();
      requestFrame();
    }

    const selection = () => target ?? Math.round(position);
    function move(step) { show(selection() + step); }

    track.addEventListener('pointerdown', event => {
      if (!event.isPrimary || event.button !== 0) return;
      gesture = { id: event.pointerId, x: event.clientX, y: event.clientY, dragging: false };
      suppressClick = false;
      updatePlayback();
    });

    track.addEventListener('pointermove', event => {
      if (gesture?.id !== event.pointerId) return;
      const distance = event.clientX - gesture.x;
      if (!gesture.dragging) {
        if (Math.abs(distance) < Math.max(9, Math.abs(event.clientY - gesture.y))) return;
        track.setPointerCapture(event.pointerId);
        gesture.dragging = true;
        gesture.start = gesture.position = position;
        gesture.selection = selection();
        track.dataset.dragging = '';
      }
      if (reducedMotion.matches) return;
      const width = track.clientWidth;
      const stride = matchMedia('(max-width: 620px)').matches
        ? Math.max(84, Math.min(width * .29, 145))
        : Math.max(112, Math.min(width * .25, 308));
      gesture.position = gesture.start - distance / stride;
      requestFrame();
    });

    function release(event) {
      if (gesture?.id !== event.pointerId) return;
      const finished = gesture;
      gesture = null;
      delete track.dataset.dragging;
      suppressClick = finished.dragging;
      if (!finished.dragging) {
        updatePlayback();
        return;
      }
      const distance = event.clientX - finished.x;
      let nextIndex = finished.selection;
      if (event.type === 'pointerup' && Math.abs(distance) > 32) {
        const step = distance < 0 ? 1 : -1;
        const nearest = Math.round(finished.position);
        nextIndex = nearest === nextIndex ? nextIndex + step : nearest;
      }
      show(nextIndex);
    }
    track.addEventListener('pointerup', release);
    track.addEventListener('pointercancel', release);
    track.addEventListener('lostpointercapture', event => {
      if (event.target === track) release(event);
    });
    track.addEventListener('pointerleave', event => {
      if (!gesture?.dragging) release(event);
    });
    useArrowKeys(track, move);
    photos.forEach((photo, index) => photo.addEventListener('click', event => {
      const center = selection();
      if (!suppressClick || event.detail === 0) show(center + distanceFrom(index, center));
      suppressClick = false;
    }));
    previous.addEventListener('click', () => move(-1));
    next.addEventListener('click', () => move(1));

    gallery.addEventListener('focusin', updatePlayback);
    gallery.addEventListener('focusout', () => requestAnimationFrame(updatePlayback));
    reducedMotion.addEventListener('change', updatePlayback);
    document.addEventListener('visibilitychange', updatePlayback);
    new IntersectionObserver(([entry]) => {
      inView = entry.intersectionRatio >= .4;
      updatePlayback();
    }, { threshold: .4 }).observe(gallery);

    draw();
    track.dataset.ready = '';
  }

  function formatDate(date) {
    return date.split('-').reverse().join('/');
  }

  function initResults(library) {
    const folders = [...library.querySelectorAll('[data-month]')];
    const dateHeading = library.querySelector('#result-date');
    const dateLabel = library.querySelector('.result-choose-date');
    const dateSelect = dateLabel.querySelector('select');
    const photoButton = library.querySelector('.result-photo');
    const image = photoButton.querySelector('img');
    const counter = library.querySelector('.result-count');
    const openImage = library.querySelector('.result-open');
    let exam = examSessions['11'][0];
    let index = 0;
    let request = 0;
    let turn;
    let startX = null;
    let suppressClick = false;

    function pathFor(session, position) {
      return 'img/ket-qua-thi/' + session.date + '/' + String(position + 1).padStart(2, '0') + '.jpg';
    }

    async function showPhoto(direction = 0) {
      const currentRequest = ++request;
      const path = pathFor(exam, index);
      if (image.getAttribute('src') !== path) {
        const incoming = new Image();
        incoming.src = path;
        await incoming.decode().catch(() => {});
        if (currentRequest !== request) return;
        image.src = path;
      }
      image.alt = 'Ảnh kết quả thi ngày ' + formatDate(exam.date) + ', ảnh ' + (index + 1);
      openImage.href = path;
      counter.textContent = 'Ảnh ' + (index + 1) + ' / ' + exam.count;

      turn?.cancel();
      if (!reducedMotion.matches && direction) {
        turn = image.animate([
          { transform: 'perspective(850px) rotateY(' + (direction * 32) + 'deg) translateX(' + (direction * 24) + 'px)', opacity: .38 },
          { transform: 'none', opacity: 1 }
        ], { duration: 420, easing: 'cubic-bezier(.2,.72,.23,1)' });
      }
    }

    function selectExam(session) {
      exam = session;
      index = 0;
      dateHeading.textContent = 'Đợt thi ngày ' + formatDate(exam.date);
      showPhoto();
    }

    function chooseMonth(month) {
      folders.forEach(folder => folder.setAttribute('aria-pressed', String(folder.dataset.month === month)));
      const sessions = examSessions[month];
      dateSelect.replaceChildren(...sessions.map(session => new Option(formatDate(session.date), session.date)));
      dateLabel.hidden = sessions.length < 2;
      selectExam(sessions[0]);
    }

    function move(step) {
      index = (index + step + exam.count) % exam.count;
      showPhoto(step);
    }

    folders.forEach(folder => folder.addEventListener('click', () => {
      if (folder.getAttribute('aria-pressed') !== 'true') chooseMonth(folder.dataset.month);
    }));
    dateSelect.addEventListener('change', () => {
      const month = dateSelect.value.slice(5, 7);
      const session = examSessions[month].find(item => item.date === dateSelect.value);
      selectExam(session);
    });
    library.querySelectorAll('[data-step]').forEach(button =>
      button.addEventListener('click', () => move(Number(button.dataset.step))));
    useArrowKeys(photoButton, move);
    photoButton.addEventListener('click', event => {
      if (!suppressClick || event.detail === 0) move(1);
      suppressClick = false;
    });
    photoButton.addEventListener('pointerdown', event => {
      suppressClick = false;
      if (event.pointerType === 'touch') startX = event.clientX;
    });
    photoButton.addEventListener('pointercancel', () => { startX = null; });
    photoButton.addEventListener('pointerup', event => {
      if (startX === null) return;
      const distance = event.clientX - startX;
      startX = null;
      if (Math.abs(distance) < 35) return;
      suppressClick = true;
      move(distance < 0 ? 1 : -1);
    });
    chooseMonth('11');
  }

  function init() {
    const heroArt = document.querySelector('.hero-art');
    const gallery = document.querySelector('.class-reel');
    const results = document.querySelector('.results-library');
    if (!heroArt || !gallery || !results || heroArt.closest('x-dc')) return false;
    initHeroTilt(heroArt);
    initClassReel(gallery);
    initResults(results);
    return true;
  }

  if (!init()) {
    const observer = new MutationObserver(() => {
      if (init()) observer.disconnect();
    });
    observer.observe(document.body, { childList: true, subtree: true });
  }
})();
