import { initCalculator, calculate } from './calculator.js';

const $ = (selector) => document.querySelector(selector);
const $$ = (selector) => [...document.querySelectorAll(selector)];
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
const euro = new Intl.NumberFormat('de-DE', { style: 'currency', currency: 'EUR', maximumFractionDigits: 0 });
const money = (value) => euro.format(value);

for (const icon of $$('[data-icon]')) {
  const name = icon.dataset.icon;
  const symbol = ['ne', 'up', 'down', 'left'].includes(name) ? 'arrow' : name;
  icon.setAttribute('aria-hidden', 'true');
  icon.innerHTML = '<svg viewBox="0 0 24 24"><use href="#' + symbol + '"/></svg>';
}

// Fixed navigation and keyboard-accessible drawer
const menu = $('.menu');
const header = $('#site-header');
function setMenu(open) {
  document.body.classList.toggle('menu-open', open);
  menu.setAttribute('aria-expanded', String(open));
  menu.setAttribute('aria-label', open ? 'Menü schließen' : 'Menü öffnen');
  if (open) $('#site-nav a').focus();
}
menu.addEventListener('click', () => setMenu(menu.getAttribute('aria-expanded') !== 'true'));
document.addEventListener('click', (event) => {
  if (!menu.contains(event.target) && document.body.classList.contains('menu-open')) setMenu(false);
});
document.addEventListener('keydown', (event) => {
  if (event.key === 'Escape' && document.body.classList.contains('menu-open')) {
    setMenu(false);
    menu.focus();
  }
});
header.addEventListener('focusout', (event) => {
  if (event.relatedTarget && !header.contains(event.relatedTarget)) setMenu(false);
});
matchMedia('(max-width:900px)').addEventListener('change', () => setMenu(false));
const updateHeader = () => header.classList.toggle('scrolled', scrollY > 24);
addEventListener('scroll', updateHeader, { passive: true });
updateHeader();

// The first image is the only one needed for first paint.
const hero = $('.cover-image');
const photos = [
  ['Haus am Wald', hero.src, hero.alt],
  ['Wohnraum', 'assets/stock/house-interior-1216.webp', 'Sessel vor einem großen Fenster mit Waldblick'],
  ['Holzfassade', 'assets/stock/house-dusk-1216.webp', 'Abendlicht auf der Holzfassade eines Hauses'],
];
let active = 0;
async function changePhoto(delta) {
  const next = (active = (active + delta + photos.length) % photos.length);
  const [title, path, alt] = photos[next];
  const image = new Image();
  image.src = path;
  try {
    await image.decode();
  } catch {
    return;
  }
  if (active !== next) return;
  hero.removeAttribute('srcset');
  hero.src = path;
  hero.alt = alt;
  if (!reduced.matches) hero.animate([{ opacity: 0.42 }, { opacity: 1 }], { duration: 480 });
  $('#slide-title').textContent = title;
  $('.slide-count').textContent = '0' + (next + 1);
  $('.rail').style.setProperty('--pct', ((next + 1) * 100) / photos.length + '%');
}
$$('.slides button').forEach((btn, i) => btn.addEventListener('click', () => changePhoto(i ? 1 : -1)));

const calculator = initCalculator();
const grant = $('#funding');
grant.addEventListener('input', () => {
  $('#grant').value = money(+grant.value);
  $('#balance').textContent = money(calculator.assumptions.investment.value - grant.value);
});

for (const example of $$('.example')) {
  const { area, fuel, insulation } = example.dataset;
  const amount = calculate({ area: +area, fuel, insulation }).yearlySaving;
  example.querySelector('.outcome').textContent =
    money(Math.abs(amount)) + (amount < 0 ? ' mehr' : ' weniger') + ' pro Jahr im Modell';
  example.addEventListener('click', () => {
    $('#area').value = area;
    $('#calc-form').elements.fuel.value = fuel;
    $('#insulation').value = insulation;
    calculator.update();
  });
}

const locations = [
  [
    'Hauswand',
    3,
    'Kurze Leitungswege. Die Fassade kann den Schall zurückwerfen.',
    'Prüfen Sie die Geräuschbelastung am Fenster direkt über der Anlage.',
  ],
  [
    'Hausseite',
    7,
    'Seitlich bleibt die Terrasse frei. Auch Fenster auf dem Nachbargrundstück zählen.',
    'In engen Durchgängen können gegenüberliegende Wände den Schall reflektieren.',
  ],
  [
    'Garten',
    9,
    'Mehr Abstand zum Haus. Dafür wird der Leitungsweg länger.',
    'Abstand kann helfen. Prüfen Sie auch die Lage der benachbarten Schlafräume.',
  ],
];
let position = 0;
let night = false;
function showPlacement() {
  const plan = $('.site-plan');
  const [place, distance, dayText, nightText] = locations[position];
  plan.dataset.position = position;
  plan.classList.toggle('night', night);
  plan.setAttribute(
    'aria-label',
    'Hausmodell bei ' + (night ? 'Nacht' : 'Tag') + ' mit Wärmepumpe am Standort ' + place,
  );
  $$('.positions button').forEach((button, i) => button.setAttribute('aria-pressed', String(i === position)));
  $$('.day-switch button').forEach((button, i) => button.setAttribute('aria-pressed', String(i === +night)));
  $('.position-note strong').textContent = 'Ca. ' + distance + ' m zum Schlafzimmerfenster';
  $('.position-note p').textContent = night ? nightText : dayText;
}
$$('.positions button').forEach((button, i) =>
  button.addEventListener('click', () => {
    position = i;
    showPlacement();
  }),
);
$$('.day-switch button').forEach((button, i) =>
  button.addEventListener('click', () => {
    night = Boolean(i);
    showPlacement();
  }),
);
showPlacement();

// Anonymous three-step consultation
const consultation = $('#consultation');
const questions = [
  ['Wie wohnen Sie?', ['Einfamilienhaus', 'Reihenhaus', 'Mehrfamilienhaus']],
  ['Wie heizen Sie heute?', ['Gas', 'Heizöl', 'Andere Heizung']],
  ['Ihr nächster Schritt', []],
];
let answers = [];
function showQuestion() {
  const step = answers.length;
  const [title, options] = questions[step];
  $('#step').textContent = '0' + (step + 1) + ' / 03';
  $('#question').textContent = title;
  $('#back').hidden = !step;
  const box = $('#responses');
  box.replaceChildren();
  for (const option of options) {
    const button = document.createElement('button');
    button.textContent = option;
    button.addEventListener('click', () => {
      answers.push(option);
      showQuestion();
      (box.querySelector('button') || $('#back')).focus({ preventScroll: true });
    });
    box.append(button);
  }
  if (step === 2) {
    const text = document.createElement('p');
    text.textContent =
      answers.join(' · ') +
      '. Halten Sie Ihre letzte Heizkostenabrechnung und Angaben zu Ihren Heizkörpern bereit. ' +
      [
        'Für Ihr Haus ist eine raumweise Heizlastberechnung der nächste Schritt.',
        'Beim Reihenhaus lohnt sich zuerst ein Blick auf Fenster und Abstände zu den Nachbarn.',
        'Klären Sie zuerst, wie die Wohnungen mit Heizung und Warmwasser versorgt werden.',
      ][questions[0][1].indexOf(answers[0])];
    const finish = document.createElement('button');
    finish.textContent = 'Demo abschließen ✓';
    finish.addEventListener('click', () => consultation.close());
    box.append(text, finish);
  }
}
$('#consult').addEventListener('click', () => {
  answers = [];
  showQuestion();
  consultation.showModal();
});
$('#back').addEventListener('click', () => {
  answers.pop();
  showQuestion();
  $('#responses button').focus();
});
$$('dialog .close').forEach((button) =>
  button.addEventListener('click', () => button.closest('dialog').close()),
);
for (const dialog of $$('dialog')) {
  dialog.addEventListener('click', (event) => {
    if (event.target !== dialog) return;
    const rect = dialog.getBoundingClientRect();
    if (
      event.clientX < rect.left ||
      event.clientX > rect.right ||
      event.clientY < rect.top ||
      event.clientY > rect.bottom
    )
      dialog.close();
  });
}
if (!reduced.matches && 'IntersectionObserver' in window) {
  const reveal = new IntersectionObserver((entries) => {
    for (const entry of entries)
      if (entry.isIntersecting) {
        reveal.unobserve(entry.target);
        entry.target.animate(
          [
            { transform: 'translateY(12px)', opacity: 0.5 },
            { transform: 'none', opacity: 1 },
          ],
          { duration: 460, easing: 'cubic-bezier(.22,1,.36,1)' },
        );
      }
  });
  $$('.chapter h2,.process li,.example').forEach((el) => reveal.observe(el));
}
import('./teardown.js');
