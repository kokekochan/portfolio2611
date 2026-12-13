import { airflow } from './airflow.js';
const $ = (selector) => document.querySelector(selector);
const track = $('.teardown');
const stage = $('.assembly');
const view = $('.assembly-view');
const canvas = view.querySelector('canvas');
const still = view.querySelector('img');
const pin = view.querySelector('.pin');
const steps = [...stage.querySelectorAll('.step-nav button')];
const viewer = $('#viewer');
const spread = $('#spread');
const orbit = $('#orbit');
const wire = $('#wire');
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
const compact = matchMedia('(max-height:535px)');
const discrete = () => reduced.matches || compact.matches;
const chapters = [
  [
    0,
    'Luft-Wasser-Wärmepumpe',
    'Wärme in',
    'Einzelteilen.',
    'Scrollen Sie durch die Wärmepumpe. Entdecken Sie, wie aus Außenluft Heizwärme wird.',
  ],
  [
    0.3,
    'Luftstrom',
    'Luft wird',
    'Wärme.',
    'Zwei Ventilatoren ziehen die Außenluft durch den Wärmetauscher. Das Kältemittel nimmt ihre Wärme auf.',
  ],
  [
    0.5,
    'Gehäuse',
    'Unter der',
    'Verkleidung.',
    'Die abgewinkelte Frontplatte umschließt den rechten Bereich. Dahinter liegen Elektrik und Wasserkreislauf.',
  ],
  [
    0.7,
    'Anschlusskasten',
    'Die Elektrik',
    'im Blick.',
    'Unter der oberen Platte sitzt der Anschlusskasten. Hinter seiner Abdeckung sind die Klemmen zu sehen.',
  ],
  [
    1,
    'Wasserkreislauf',
    'Wasser in',
    'Bewegung.',
    'Die Pumpe rechts unten hält das Heizwasser im Umlauf. So gelangt die Wärme vom Außengerät ins Haus.',
  ],
];
const clamp = (value) => Math.max(0, Math.min(1, value));
let draw,
  queued = false,
  previous = -1,
  selected = 0,
  scrollProgress = 0;
function fallback() {
  draw = null;
  ambient.hidden = true;
  $('.wind').hidden = true;
  $('#inspect span').textContent = 'Ansichten';
  pin.hidden = true;
  still.hidden = false;
  canvas.hidden = true;
  orbit.parentElement.hidden = wire.hidden = true;
  $('.fallback').hidden = false;
  schedule();
}

const play = $('#play');
const ambient = $('#ambient');
const paint = airflow($('.wind'));
const header = $('#site-header');
let running = false,
  paused = false,
  clock = 0,
  entered = 0,
  stamp = 0,
  prevTime = 0;
let hand = 0,
  tilt = 0,
  playbackStart = 0;
function setPlaying(value) {
  running = value;
  play.querySelector('path').setAttribute('d', value ? 'M4 3H8V17H4ZM12 3H16V17H12Z' : 'M5 3 17 10 5 17Z');
  play.querySelector('span').textContent = value
    ? 'Anhalten'
    : scrollProgress > 0.99
      ? 'Von vorn'
      : scrollProgress > 0
        ? 'Abspielen'
        : 'Animation starten';
  schedule();
}
function pause(value) {
  paused = value;
  ambient.setAttribute('aria-pressed', String(value));
  ambient.setAttribute('aria-label', value ? 'Bewegung fortsetzen' : 'Bewegung pausieren');
  track.toggleAttribute('data-paused', value);
  if (value) setPlaying(false);
  schedule();
}
function stop() {
  if (running) setPlaying(false);
}
ambient.addEventListener('click', () => pause(!paused));
play.addEventListener('click', () => {
  if (running) {
    pause(true);
    return;
  }
  if (scrollProgress >= 0.99) scrollTo({ top: 0, behavior: 'instant' });
  pause(false);
  playbackStart = performance.now() - (scrollProgress >= 0.99 ? 0 : scrollProgress * 14000);
  setPlaying(true);
});
for (const name of ['wheel', 'touchstart', 'keydown', 'pointerdown']) {
  addEventListener(
    name,
    (e) => {
      if (name === 'wheel' || !play.contains(e.target)) stop();
    },
    { passive: true },
  );
}
stage.addEventListener(
  'pointermove',
  (e) => {
    if (e.pointerType === 'mouse') hand = (2 * e.clientX) / innerWidth - 1;
  },
  { passive: true },
);
stage.addEventListener('pointerleave', () => {
  hand = 0;
});
function setChapter(index, label, first, second, description) {
  const was = previous;
  previous = selected = index;
  track.toggleAttribute('data-detail', index !== 0);
  $('.assembly-number').textContent = index === 0 ? label : '0' + (index + 1) + ' / 05   ·   ' + label;
  const point = document.createElement('span');
  point.textContent = '.';
  $('h1').replaceChildren(first + ' ', document.createElement('br'), second.replace(/\.$/, ''), point);
  $('.assembly-text').textContent = description;
  steps.forEach((button, i) =>
    i === index ? button.setAttribute('aria-current', 'step') : button.removeAttribute('aria-current'),
  );
  if (!discrete() && !paused) {
    const shift = was > index ? -1 : 1;
    ['.assembly-number', 'h1', '.assembly-text'].forEach((selector, i) => {
      const el = $(selector);
      el.getAnimations().forEach((m) => m.cancel());
      el.animate(
        [
          {
            opacity: 0,
            transform: 'translateY(' + shift * (16 + i * 7) + 'px)',
            clipPath: 'inset(0 0 42% 0)',
          },
          { opacity: 1, transform: 'none', clipPath: 'inset(0 0 0% 0)' },
        ],
        {
          duration: was < 0 ? 850 : 560,
          delay: i * 55,
          easing: 'cubic-bezier(.18,.84,.21,1)',
          fill: 'backwards',
        },
      );
    });
  }
}
function update(now = performance.now()) {
  queued = false;
  const rect = track.getBoundingClientRect();
  const past = rect.bottom <= stage.offsetHeight - 0.5;
  header.classList.toggle('past-studio', past);
  if (document.hidden || (!viewer.open && rect.bottom < 0)) {
    stop();
    stamp = 0;
    return;
  }
  const elapsed = stamp ? Math.max(0, (now - stamp) / 1000) : 0;
  stamp = now;
  const stillMode = discrete();
  const auto = !viewer.open && !stillMode && !paused && !past;
  if (auto) {
    clock += Math.min(0.18, elapsed);
    tilt += (hand - tilt) * (1 - Math.exp(-elapsed * 6));
    if (draw) entered = Math.min(1, entered + elapsed / 1.65);
  }
  if (!viewer.open) {
    const length = Math.max(1, rect.height - stage.offsetHeight);
    scrollProgress = stillMode ? chapters[selected][0] : clamp(-rect.top / length);
    if (running) {
      if (!auto) stop();
      else {
        scrollProgress = clamp((now - playbackStart) / 14000);
        scrollTo({ top: scrollProgress * length, behavior: 'instant' });
        if (scrollProgress >= 0.9999) stop();
      }
    }
  }
  const progress = viewer.open ? spread.valueAsNumber / 100 : scrollProgress;
  const index = Math.min(4, Math.floor(progress * 5));
  const [offset, label, first, second, body] = chapters[index];
  const description =
    index === 0 && stillMode
      ? 'Wählen Sie unten eine Baugruppe aus, um die Wärmepumpe schrittweise zu öffnen.'
      : body;
  if (!viewer.open && previous !== index) setChapter(index, label, first, second, description);
  if (!running) {
    const text =
      scrollProgress >= 0.99 ? 'Von vorn' : scrollProgress > 0.005 ? 'Abspielen' : 'Animation starten';
    if (play.querySelector('span').textContent !== text) play.querySelector('span').textContent = text;
  }
  if (auto && (draw || running)) schedule();
  if (!viewer.open && lastProgress !== scrollProgress) {
    lastProgress = scrollProgress;
    const t = scrollProgress;
    const transform = clamp(t / 0.32);
    stage.style.setProperty('--landscape', String(1 - transform));
    stage.style.setProperty('--depth', String(1 + transform * 0.24));
    stage.style.setProperty('--drawing', String(transform));
    stage.style.setProperty('--grid-zoom', String(1.25 - t * 0.25));
    stage.style.setProperty('--widen', clamp((t - 0.155) * 9) * 17 + '%');
    stage.style.setProperty('--pin', String(clamp((t - 0.15) * 14)));
    const meter = String(Math.round(t * 100)).padStart(2, '0') + ' %';
    if ($('.meter-label').textContent !== meter) $('.meter-label').textContent = meter;
    steps.forEach((button, i) => button.style.setProperty('--part', String(clamp(t * 5 - i))));
  }
  if (index !== +canvas.dataset.frame || !canvas.dataset.frame) {
    canvas.dataset.frame = index;
    still.alt = canvas.ariaLabel = label + ' – ' + description;
  }
  if (!draw) {
    const src = 'assets/product/step-' + index + '.webp';
    if (still.getAttribute('src') !== src) still.src = src;
    return;
  }
  const idle = auto && !running && progress === prevTime;
  if (idle && now - lastPaint < 40) return;
  lastPaint = now;
  prevTime = progress;
  const pose = stillMode && !viewer.open ? offset : progress;
  if (progress > 0.03 || stillMode) entered = 1;
  const entrance = viewer.open ? 1 : 1 - (1 - entered) ** 4;
  const hubs = draw(
    pose,
    index,
    viewer.open ? orbit.valueAsNumber : 0,
    viewer.open && wire.getAttribute('aria-pressed') === 'true',
    viewer.open,
    stillMode || viewer.open ? 0 : clock,
    stillMode || viewer.open ? 0 : tilt,
    entrance,
  );
  still.hidden = true;
  if (!viewer.open && hubs) {
    const box = view.getBoundingClientRect();
    const top = stage.getBoundingClientRect().top;
    paint(
      clock,
      pose,
      hubs.map((p) => [box.left + ((1 + p.x) * box.width) / 2, box.top - top + ((1 - p.y) * box.height) / 2]),
    );
  }
}
let lastPaint = 0,
  lastProgress = -1;
function schedule() {
  if (!queued) requestAnimationFrame(update);
  queued = true;
}
document.addEventListener('visibilitychange', () => {
  if (document.hidden) stop();
  schedule();
});
async function startRenderer() {
  try {
    const { createStudio } = await import('./studio.js');
    if (!canvas.getContext('webgl2', { alpha: true, antialias: true })) return fallback();
    draw = createStudio(canvas, pin);
    schedule();
  } catch (error) {
    console.warn('Statische Darstellung aktiv', error);
    fallback();
  }
}
const near = new IntersectionObserver(
  (entries) => {
    if (entries.some((item) => item.isIntersecting)) {
      near.disconnect();
      startRenderer();
    }
  },
  { rootMargin: '500px 0px' },
);
near.observe(track);
canvas.addEventListener('webglcontextlost', fallback);
steps.forEach((button, i) =>
  button.addEventListener('click', () => {
    stop();
    selected = i;
    if (discrete()) return schedule();
    const top = scrollY + track.getBoundingClientRect().top - parseFloat(getComputedStyle(stage).top);
    scrollTo({ top: top + (track.offsetHeight - stage.offsetHeight) * chapters[i][0], behavior: 'smooth' });
  }),
);

// Move the same canvas to the inspector so the GPU only owns one scene.
function reset() {
  spread.value = Math.round(scrollProgress * 100);
  orbit.value = 0;
  wire.setAttribute('aria-pressed', 'false');
  schedule();
}
$('#inspect').addEventListener('click', () => {
  $('#mount').append(view);
  viewer.showModal();
  reset();
});
viewer.addEventListener('close', () => {
  $('.studio-foot').before(view);
  schedule();
});
$('#reset').addEventListener('click', reset);
wire.addEventListener('click', () => {
  wire.setAttribute('aria-pressed', String(wire.getAttribute('aria-pressed') !== 'true'));
  schedule();
});
spread.addEventListener('input', schedule);
orbit.addEventListener('input', schedule);
let startX, startAngle;
canvas.addEventListener('pointerdown', (event) => {
  if (!viewer.open) return;
  canvas.setPointerCapture(event.pointerId);
  startX = event.clientX;
  startAngle = orbit.valueAsNumber;
});
canvas.addEventListener('pointermove', (event) => {
  if (!viewer.open || !canvas.hasPointerCapture(event.pointerId)) return;
  orbit.value = ((startAngle + ((event.clientX - startX) * 300) / canvas.clientWidth + 540) % 360) - 180;
  schedule();
});
addEventListener('scroll', schedule, { passive: true });
new ResizeObserver(schedule).observe(stage);
new ResizeObserver(schedule).observe(view);
for (const query of [reduced, compact]) {
  query.addEventListener('change', () => {
    previous = -1;
    schedule();
  });
}
schedule();
