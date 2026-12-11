export const USE_CROSSFADE_LOOP = true;

export function initHeroMedia({
  root = document.querySelector('.hero'),
  videos = [...document.querySelectorAll('[data-hero-video]')],
  toggle = document.querySelector('[data-motion-toggle]'),
  reduced = false,
  onToggle = () => {},
} = {}) {
  if (!root || !videos.length) {
    return { setPaused() {}, dispose() {} };
  }

  const label = toggle?.querySelector('[data-motion-label]');
  const fadeDuration = 1100;
  let active = 0;
  let ready = false;
  let failed = false;
  let fading = false;
  let inView = true;
  let manuallyPaused = reduced;
  let fadeTimer = 0;

  videos.forEach((video) => {
    video.muted = true;
    video.defaultMuted = true;
    video.playsInline = true;
    video.loop = !USE_CROSSFADE_LOOP && video === videos[0];
    video.removeAttribute(USE_CROSSFADE_LOOP ? 'loop' : 'autoplay');
    video.style.opacity = '0';
  });
  if (!USE_CROSSFADE_LOOP) videos.slice(1).forEach((video) => { video.style.display = 'none'; });

  function updateToggle() {
    if (!toggle) return;
    const text = manuallyPaused ? 'Abspielen' : 'Pause';
    toggle.dataset.paused = String(manuallyPaused);
    toggle.setAttribute('aria-label', manuallyPaused ? 'Hintergrundbewegung abspielen' : 'Hintergrundbewegung pausieren');
    if (label) label.textContent = text;
    root.classList.toggle('is-motion-paused', manuallyPaused);
  }

  function showActive() {
    videos.forEach((video, index) => {
      if (index !== active && !fading) video.style.opacity = '0';
    });
    if (ready && !failed) videos[active].style.opacity = '1';
  }

  async function playActive() {
    if (manuallyPaused || !inView || failed) return;
    if (videos[active].readyState >= 2) {
      ready = true;
      showActive();
    }
    try {
      await videos[active].play();
    } catch {
      // Autoplay can be deferred by the browser. The poster and firefly layer remain valid.
    }
  }

  function beginCrossfade() {
    if (!USE_CROSSFADE_LOOP || fading || !ready || manuallyPaused || !inView || failed) return;
    const current = videos[active];
    const nextIndex = 1 - active;
    const next = videos[nextIndex];
    if (!next || !(current.duration > 2) || current.duration - current.currentTime > 1.2) return;

    fading = true;
    try {
      next.currentTime = 0;
    } catch {
      fading = false;
      return;
    }
    next.play().then(() => {
      next.style.opacity = '1';
      current.style.opacity = '0';
      fadeTimer = window.setTimeout(() => {
        current.pause();
        active = nextIndex;
        fading = false;
        showActive();
      }, fadeDuration);
    }).catch(() => {
      fading = false;
    });
  }

  function checkLoop() {
    if (fading || videos[active].paused) return;
    beginCrossfade();
  }

  videos.forEach((video, index) => {
    video.addEventListener('canplay', () => {
      if (index !== active || failed) return;
      ready = true;
      showActive();
      playActive();
    });
    video.addEventListener('timeupdate', checkLoop);
    video.addEventListener('error', () => {
      if (index !== active) return;
      failed = true;
      videos.forEach((item) => { item.style.opacity = '0'; });
    });
  });

  const observer = 'IntersectionObserver' in window
    ? new IntersectionObserver(([entry]) => {
        inView = entry.isIntersecting;
        if (!inView) videos.forEach((video) => video.pause());
        else playActive();
      }, { rootMargin: '10% 0px' })
    : null;
  observer?.observe(root);

  function setPaused(value) {
    manuallyPaused = Boolean(value);
    if (manuallyPaused) videos.forEach((video) => video.pause());
    else playActive();
    updateToggle();
    onToggle(manuallyPaused);
  }

  function onClick() {
    setPaused(!manuallyPaused);
  }
  toggle?.addEventListener('click', onClick);
  updateToggle();
  if (!reduced) playActive();
  else if (videos[active].readyState >= 2) {
    ready = true;
    showActive();
  }

  return {
    setPaused,
    get paused() { return manuallyPaused; },
    dispose() {
      window.clearTimeout(fadeTimer);
      observer?.disconnect();
      toggle?.removeEventListener('click', onClick);
      videos.forEach((video) => video.pause());
    },
  };
}
