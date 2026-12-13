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
    'Scrollen Sie durch die Baugruppen. Beim Zurückscrollen setzt sich die Wärmepumpe wieder zusammen.',
  ],
  [
    0.3,
    'Luftstrom',
    'Zwei Wege',
    'für Luft.',
    'Hinter den beiden Gittersegmenten sitzen zwei Axialventilatoren. Sie bewegen Außenluft durch die Einheit.',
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
    'Rechts unten liegen Pumpe und Magnetfilter. Die Pumpe hält das Heizwasser im Umlauf. Die Leitungswege sind vereinfacht.',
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
  $('#inspect').firstChild.textContent = 'Ansichten öffnen ';
  pin.hidden = true;
  still.hidden = false;
  canvas.hidden = true;
  orbit.parentElement.hidden = wire.hidden = true;
  $('.fallback').hidden = false;
  schedule();
}

function update() {
  queued = false;
  const rect = track.getBoundingClientRect();
  if (!viewer.open && (rect.bottom < 0 || rect.top > innerHeight)) return;
  if (!viewer.open) {
    const top = parseFloat(getComputedStyle(stage).top);
    scrollProgress = discrete()
      ? chapters[selected][0]
      : clamp((top - rect.top) / Math.max(1, rect.height - stage.offsetHeight));
  }
  const progress = viewer.open ? spread.valueAsNumber / 100 : scrollProgress;
  const index = Math.min(4, Math.floor(progress * 5));
  const [offset, label, first, second, body] = chapters[index];
  const description =
    index === 0 && discrete()
      ? 'Wählen Sie unten eine Baugruppe aus, um die Wärmepumpe schrittweise zu öffnen.'
      : body;
  if (!viewer.open && previous !== index) {
    previous = selected = index;
    stage.querySelector('.assembly-number').textContent = '0' + (index + 1) + ' / 05   ·   ' + label;
    stage.querySelector('h2').replaceChildren(first + ' ', document.createElement('br'), second);
    stage.querySelector('.assembly-text').textContent = description;
    steps.forEach((button, i) =>
      i === index ? button.setAttribute('aria-current', 'step') : button.removeAttribute('aria-current'),
    );
  }
  stage.style.setProperty('--progress', scrollProgress * 100 + '%');
  still.alt = canvas.ariaLabel = label + ' – ' + description;
  if (!draw) {
    const src = 'assets/product/step-' + index + '.webp';
    if (still.getAttribute('src') !== src) still.src = src;
    return;
  }
  draw(
    discrete() && !viewer.open ? offset : progress,
    index,
    viewer.open ? orbit.valueAsNumber : 0,
    viewer.open && wire.getAttribute('aria-pressed') === 'true',
    viewer.open,
  );
  still.hidden = true;
}
function schedule() {
  if (!queued) requestAnimationFrame(update);
  queued = true;
}

async function startRenderer() {
  try {
    const { createStudio } = await import('./studio.js');
    if (!canvas.getContext('webgl2', { alpha: true, antialias: true })) return fallback();
    draw = createStudio(canvas, pin);
    update();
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
  previous = -1;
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
update();
