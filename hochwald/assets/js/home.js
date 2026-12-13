const $ = (selector) => document.querySelector(selector);
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
const clamp = (x, lo, hi) => Math.min(hi, Math.max(lo, x));

function filmPlayer() {
  const movie = $('#wohnen video'),
    toggle = $('#film-toggle'),
    slider = $('#film-time');
  const names = ['Am Waldrand', 'Auf der Terrasse', 'Blaue Stunde'];
  let visible = false,
    manual = null,
    chapter = 0;
  // Use a local media URL so frame seeking also works on static hosts
  // that serve the full movie for every HTTP byte-range request.
  let source, pending;
  const autoplay = () => manual ?? !(reduced.matches || navigator.connection?.saveData);
  function load() {
    if (source) return source;
    source = fetch(movie.dataset.film)
      .then((response) => {
        if (!response.ok) throw new Error('Film nicht verfügbar');
        return response.blob();
      })
      .then((blob) => {
        movie.src = URL.createObjectURL(blob);
        movie.preload = 'auto';
        movie.load();
        return true;
      })
      .catch(() => {
        $('.gallery').hidden = true;
        return false;
      });
    return source;
  }
  function playback() {
    const playing = !movie.paused;
    toggle.classList.toggle('playing', playing);
    toggle.setAttribute('aria-label', playing ? 'Film pausieren' : 'Film abspielen');
  }
  async function sync() {
    if (!visible || document.hidden || !autoplay()) {
      movie.pause();
      return;
    }
    if ((await load()) && visible && !document.hidden && autoplay()) movie.play().catch(playback);
  }
  function timeline(seconds) {
    chapter = clamp(Math.floor(seconds / 6), 0, 2);
    $('.film-time').textContent = '00:' + String(Math.floor(seconds)).padStart(2, '0');
    slider.value = seconds;
    slider.style.setProperty('--played', (seconds / 18) * 100 + '%');
    $('#slide-title').textContent = names[chapter];
    $('.slide-count').textContent = '0' + (chapter + 1);
    $('.rail').style.setProperty('--pct', ((chapter + 1) * 100) / 3 + '%');
  }
  function seek(seconds) {
    pending = seconds;
    timeline(seconds);
    if (movie.readyState) applySeek();
    else load();
  }
  function applySeek() {
    if (pending !== undefined) {
      movie.currentTime = pending;
      pending = undefined;
    }
  }
  movie.addEventListener('loadedmetadata', applySeek);
  $('.slides')
    .querySelectorAll('button')
    .forEach((btn, i) => btn.addEventListener('click', () => seek(((chapter + (i ? 1 : 2)) % 3) * 6 + 0.01)));
  toggle.addEventListener('click', () => {
    manual = movie.paused;
    sync();
  });
  slider.addEventListener('input', () => seek(slider.valueAsNumber));
  movie.addEventListener('timeupdate', () => {
    if (pending === undefined) timeline(movie.currentTime);
  });
  movie.addEventListener('play', playback);
  movie.addEventListener('pause', playback);
  movie.addEventListener('error', () => {
    movie.removeAttribute('src');
    $('.gallery').hidden = true;
  });
  reduced.addEventListener('change', () => {
    manual = null;
    sync();
  });
  document.addEventListener('visibilitychange', sync);
  const nearby = new IntersectionObserver(
    ([entry]) => {
      if (entry.isIntersecting && autoplay()) {
        nearby.disconnect();
        load();
      }
    },
    { rootMargin: '650px 0px' },
  );
  nearby.observe(movie);
  new IntersectionObserver(
    ([entry]) => {
      visible = entry.isIntersecting && entry.intersectionRatio >= 0.04;
      sync();
    },
    { threshold: 0.04 },
  ).observe(movie);
}

// Both house sections share a single graphics context. Only the visible
// scene draws, and it sleeps once the camera and lighting have settled.
export function initHome() {
  filmPlayer();
  const plan = $('.site-plan'),
    closing = $('.night-view');
  const canvas = document.createElement('canvas');
  canvas.setAttribute('aria-hidden', 'true');
  const scenes = new Map();
  let renderer,
    loadModel,
    active,
    frame,
    stamp = 0,
    from = 0,
    place = 0,
    mix = 1,
    night = 0,
    light = 0;
  const line = plan.querySelector('.sightline');
  const dots = line.querySelectorAll('circle');
  const win = plan.querySelector('.window-label');
  function project(anchors, w, h) {
    anchors.forEach((v, i) => {
      const x = ((v.x + 1) * w) / 2,
        y = ((1 - v.y) * h) / 2;
      dots[i].setAttribute('cx', x);
      dots[i].setAttribute('cy', y);
      line.firstElementChild.setAttribute('x' + (i + 1), x);
      line.firstElementChild.setAttribute('y' + (i + 1), y);
      if (!i) {
        win.style.left = x + 'px';
        win.style.top = y - 20 + 'px';
      }
    });
  }
  function schedule() {
    if (!frame && active && !document.hidden) frame = requestAnimationFrame(draw);
  }
  function draw(now) {
    frame = 0;
    if (!active || document.hidden) return;
    const dt = stamp ? clamp((now - stamp) / 1000, 0, 0.1) : 0;
    stamp = now;
    const s = scenes.get(active);
    if (!s.draw) return;
    const w = active.clientWidth,
      h = active.clientHeight;
    if (!w || !h) return;
    const scale = Math.min(1.7, devicePixelRatio, 1600 / w);
    const rw = Math.round(w * scale),
      rh = Math.round(h * scale);
    if (canvas.width !== rw || canvas.height !== rh) renderer.setSize(rw, rh, false);
    const smooth = (x, target) =>
      reduced.matches || Math.abs(x - target) < 0.001 ? target : target + (x - target) * Math.exp(-dt * 6.4);
    s.angle = smooth(s.angle, s.target);
    light = smooth(light, night);
    mix = reduced.matches ? 1 : Math.min(1, mix + dt * 1.6);
    const aspect = w / h;
    if (active === plan) {
      const anchors = s.draw(renderer, {
        aspect,
        angle: s.angle,
        night: light,
        from,
        place,
        mix: mix * mix * (3 - 2 * mix),
      });
      project(anchors, w, h);
    } else {
      const compact = aspect < 1.24;
      s.draw(renderer, {
        aspect,
        angle: s.angle,
        night: 1,
        shift: compact ? 0 : 0.215,
        aim: compact ? 2.45 : 3.75,
        distance: compact ? Math.max(20, 19.5 / aspect) : 20,
        elevation: 3.7,
      });
    }
    if (s.angle !== s.target || mix !== 1 || light !== night) schedule();
  }
  function rotate(el, angle) {
    const s = scenes.get(el);
    const [min, max] = el === closing ? [-0.71, 0.04] : place === 1 ? [-1.28, -0.38] : [-0.96, 0.79];
    s.target = clamp(angle, min, max);
    s.buttons[0].disabled = s.target === min;
    s.buttons[1].disabled = s.target === max;
    schedule();
  }
  function detach() {
    if (!active) return;
    const s = scenes.get(active);
    s.controls.hidden = true;
    active.classList.remove('modeled');
    line.setAttribute('hidden', '');
    win.removeAttribute('style');
    canvas.remove();
    active = null;
  }
  function activate(el) {
    if (active === el || !loadModel) return;
    const s = scenes.get(el);
    try {
      if (!s.draw) s.draw = loadModel(el === closing);
      detach();
      active = el;
      el.prepend(canvas);
      el.classList.add('modeled');
      line.toggleAttribute('hidden', el !== plan);
      s.controls.hidden = false;
      s.angle = s.target - (reduced.matches ? 0 : el === plan ? 0.23 : 0.12);
      stamp = 0;
      schedule();
    } catch (error) {
      detach();
      console.warn('Architekturansicht nicht verfügbar', error);
    }
  }
  let loading;
  function select() {
    const el = [plan, closing]
      .filter((e) => scenes.get(e).visible)
      .sort((a, b) => scenes.get(b).visible - scenes.get(a).visible)[0];
    if (!el) return detach();
    if (loadModel) return activate(el);
    if (loading) return;
    loading = Promise.all([import('three'), import('./landscape.js')])
      .then(([T, module]) => {
        const context = canvas.getContext('webgl2', { antialias: true });
        if (!context) return;
        renderer = new T.WebGLRenderer({ canvas, context, antialias: true });
        loadModel = module.createLandscape;
        select();
      })
      .catch(() => detach());
  }
  const observer = new IntersectionObserver(
    (entries) => {
      for (const e of entries) scenes.get(e.target).visible = e.intersectionRatio;
      select();
    },
    { threshold: [0, 0.01, 0.5, 1] },
  );
  const resize = new ResizeObserver(schedule);
  canvas.addEventListener('webglcontextlost', () => {
    observer.disconnect();
    detach();
  });
  for (const el of [plan, closing]) {
    const controls = el.parentElement.querySelector('.orbit-controls');
    const buttons = controls.querySelectorAll('button');
    const s = { controls, buttons, target: el === plan ? -0.49 : -0.45, visible: 0 };
    scenes.set(el, s);
    buttons.forEach((btn, i) =>
      btn.addEventListener('click', () => rotate(el, s.target + (i ? 1 : -1) * (el === plan ? 0.29 : 0.15))),
    );
    let origin, x;
    el.addEventListener('pointerdown', (e) => {
      if (e.button !== 0 || active !== el) return;
      el.setPointerCapture(e.pointerId);
      origin = s.target;
      x = e.clientX;
    });
    el.addEventListener('pointermove', (e) => {
      if (el.hasPointerCapture(e.pointerId)) rotate(el, origin + ((x - e.clientX) / el.clientWidth) * 1.9);
    });
    observer.observe(el);
    resize.observe(el);
  }
  document.addEventListener('visibilitychange', schedule);
  reduced.addEventListener('change', schedule);
  return (index, dark) => {
    if (index !== place) {
      from = place;
      place = index;
      mix = 0;
      rotate(plan, [-0.49, -0.91, -0.22][place]);
    }
    night = Number(dark);
    schedule();
  };
}
