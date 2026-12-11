import { initFog } from './fog.js';
import { initCalculator } from './calculator.js';
import { initHeroMedia } from './hero-media.js';
import { initCinematics } from './cinematics.js';
import { initFireflies } from './fireflies.js';

const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
const mobile = matchMedia('(max-width: 860px)').matches || navigator.connection?.saveData === true;
const gsap = window.gsap;
const ScrollTrigger = window.ScrollTrigger;
const hasGsap = Boolean(gsap && ScrollTrigger);
if (hasGsap) gsap.registerPlugin(ScrollTrigger);

let lenis = null;
if (!reduced && window.Lenis) {
  lenis = hasGsap
    ? new window.Lenis({ duration: 1.05, smoothWheel: true, autoRaf: false })
    : new window.Lenis({ duration: 1.05, smoothWheel: true });
  document.documentElement.classList.add('has-lenis');
  if (hasGsap) {
    lenis.on('scroll', ScrollTrigger.update);
    gsap.ticker.add((time) => lenis.raf(time * 1000));
    gsap.ticker.lagSmoothing(0);
  }
}

// Header chrome and accessible mobile drawer.
const header = document.getElementById('site-header');
let headerQueued = false;
function updateHeader() {
  headerQueued = false;
  header?.classList.toggle('is-scrolled', scrollY > 60);
}
addEventListener('scroll', () => {
  if (headerQueued) return;
  headerQueued = true;
  requestAnimationFrame(updateHeader);
}, { passive: true });
updateHeader();

const menuToggle = document.querySelector('.menu-toggle');
const navigation = document.getElementById('site-nav');
const mobileNavigation = matchMedia('(max-width: 767px)');
let navigationOpen = false;

function setNavigation(open) {
  navigationOpen = Boolean(open) && mobileNavigation.matches;
  navigation?.classList.toggle('is-open', navigationOpen);
  menuToggle?.setAttribute('aria-expanded', String(navigationOpen));
  if (menuToggle) menuToggle.textContent = navigationOpen ? 'Schließen' : 'Menü';
  document.body.classList.toggle('nav-open', navigationOpen);
  if (navigation) navigation.inert = mobileNavigation.matches && !navigationOpen;
}
menuToggle?.addEventListener('click', () => setNavigation(!navigationOpen));
navigation?.querySelectorAll('a').forEach((link) => link.addEventListener('click', () => setNavigation(false)));
document.addEventListener('keydown', (event) => {
  if (event.key === 'Escape' && navigationOpen) setNavigation(false);
});
mobileNavigation.addEventListener('change', () => setNavigation(false));
setNavigation(false);

const fog = initFog({ canvas: document.getElementById('fog'), mobile, reduced });
const calculator = initCalculator();
const fireflies = initFireflies({ canvas: document.getElementById('site-fireflies'), reduced });
const heroMedia = initHeroMedia({
  root: document.querySelector('.hero'),
  videos: [...document.querySelectorAll('[data-hero-video]')],
  toggle: document.querySelector('[data-motion-toggle]'),
  reduced,
  onToggle: (paused) => fireflies.setPaused(paused),
});
const cinematics = initCinematics({ reduced, gsap, ScrollTrigger });

// Seven-step thermal state and Altbau/Neubau mode.
const sceneRoot = document.getElementById('haus-wrap');
const heatItems = [...document.querySelectorAll('[data-heat-step]')];
const modeButtons = [...document.querySelectorAll('[data-building-mode]')];
const stepCounter = document.querySelector('[data-step-counter]');
const rulerProgress = document.querySelector('[data-ruler-progress]');
const rulerMarker = document.querySelector('[data-ruler-marker]');
const rulerTarget = document.querySelector('[data-ruler-target]');
const rulerFlow = document.querySelector('[data-ruler-flow]');
const emitterTitle = document.querySelector('[data-emitter-title]');
const emitterDescription = document.querySelector('[data-emitter-description]');
const calloutEmitterTitle = document.querySelector('[data-callout-emitter-title]');
const temperatures = {
  neubau: [-5, -8, 65, 35, 35, 32, 28],
  altbau: [-5, -8, 80, 70, 70, 65, 55],
};
let scene = null;
let unitPreview = null;
let blueprint = null;
let pendingBlueprintModel = null;
let heatStep = 0;
let buildingMode = 'neubau';
let sceneScrollProgress = 0;
let scenePromise;

function formatTemperature(value) {
  return `${String(value).replace('-', '−')} °C`;
}

function updateCycleUI() {
  const values = temperatures[buildingMode];
  heatItems.forEach((item, index) => {
    const output = item.querySelector('[data-step-temp]');
    if (output) output.textContent = formatTemperature(values[index]);
  });
  const flowTarget = buildingMode === 'altbau' ? 70 : 35;
  const progress = Math.max(0, Math.min(1, (values[heatStep] + 25) / 100));
  if (rulerProgress) rulerProgress.style.width = `${progress * 100}%`;
  if (rulerMarker) rulerMarker.style.left = `${progress * 100}%`;
  if (rulerTarget) rulerTarget.textContent = `+${flowTarget} °C Vorlauf · max. 75 °C`;
  if (rulerFlow) rulerFlow.textContent = `VORLAUF ${flowTarget} °C`;
  if (stepCounter) stepCounter.textContent = String(heatStep + 1).padStart(2, '0');
  if (emitterTitle) emitterTitle.textContent = buildingMode === 'altbau' ? 'Heizkörper' : 'Fußbodenheizung';
  if (calloutEmitterTitle) calloutEmitterTitle.textContent = buildingMode === 'altbau' ? 'Heizkörper' : 'Fußbodenheizung';
  if (emitterDescription) {
    emitterDescription.textContent = buildingMode === 'altbau'
      ? 'Vorhandene Heizkörper geben die Wärme an die Räume ab.'
      : 'Die Flächenheizung verteilt die Wärme mit niedriger Vorlauftemperatur.';
  }
}

function setHeatStep(index) {
  const next = Math.max(0, Math.min(heatItems.length - 1, index));
  heatStep = next;
  heatItems.forEach((item, itemIndex) => {
    const active = itemIndex === next;
    item.classList.toggle('is-active', active);
    const button = item.querySelector('button');
    if (button) button.setAttribute('aria-pressed', String(active));
  });
  scene?.setHeatStep(next);
  updateCycleUI();
}

function setBuildingMode(mode) {
  buildingMode = mode === 'altbau' ? 'altbau' : 'neubau';
  modeButtons.forEach((button) => {
    button.setAttribute('aria-pressed', String(button.dataset.buildingMode === buildingMode));
  });
  scene?.setBuildingMode(buildingMode);
  updateCycleUI();
}

heatItems.forEach((item, index) => {
  item.querySelector('button')?.addEventListener('click', () => setHeatStep(index));
});
modeButtons.forEach((button) => {
  button.addEventListener('click', () => setBuildingMode(button.dataset.buildingMode));
});
setHeatStep(0);
setBuildingMode('neubau');

function sceneProgressFromRect() {
  if (!sceneRoot) return 0;
  const rect = sceneRoot.getBoundingClientRect();
  const distance = Math.max(1, sceneRoot.offsetHeight - innerHeight);
  return Math.max(0, Math.min(1, -rect.top / distance));
}

function updateSceneFromScroll(progress) {
  sceneScrollProgress = progress;
  scene?.setProgress(progress);
  const cycle = Math.max(0, Math.min(.999, (progress - .43) / .52));
  setHeatStep(Math.min(heatItems.length - 1, Math.floor(cycle * heatItems.length)));
}

function wireSceneScroll() {
  if (!scene) return;
  if (reduced) {
    scene.setProgress(0);
    setHeatStep(0);
    return;
  }
  if (hasGsap) {
    ScrollTrigger.create({
      trigger: sceneRoot,
      start: 'top top',
      end: 'bottom bottom',
      onUpdate: (self) => updateSceneFromScroll(self.progress),
    });
  } else {
    let ticking = false;
    addEventListener('scroll', () => {
      if (ticking) return;
      ticking = true;
      requestAnimationFrame(() => {
        updateSceneFromScroll(sceneProgressFromRect());
        ticking = false;
      });
    }, { passive: true });
  }
  updateSceneFromScroll(sceneProgressFromRect());
  ScrollTrigger?.refresh();
}

function startScene() {
  if (scenePromise) return scenePromise;
  scenePromise = import('./scene-house.js').then(({ initHouseScene }) => {
    try {
      scene = initHouseScene({
        canvas: document.getElementById('house-canvas'),
        root: sceneRoot,
        mobile,
        reduced,
      });
      if (scene) {
        scene.setProgress(sceneScrollProgress);
        scene.setHeatStep(heatStep);
        scene.setBuildingMode(buildingMode);
        window.__hochwald.scene = scene;
        wireSceneScroll();
      } else {
        document.documentElement.classList.add('no-webgl');
      }
    } catch (error) {
      console.warn('3D scene could not start:', error);
      document.documentElement.classList.add('no-webgl');
    }
  }).catch((error) => {
    console.warn('3D module could not load:', error);
    document.documentElement.classList.add('no-webgl');
  });
  return scenePromise;
}

if (sceneRoot && 'IntersectionObserver' in window) {
  const sceneObserver = new IntersectionObserver((entries) => {
    if (entries.some((entry) => entry.isIntersecting)) {
      startScene();
      sceneObserver.disconnect();
    }
  }, { rootMargin: '55% 0px' });
  sceneObserver.observe(sceneRoot);
} else {
  startScene();
}

// Model previews load only when the model chapter approaches the viewport.
const models = document.getElementById('modelle');
if (models) {
  const previewObserver = new IntersectionObserver((entries) => {
    if (!entries.some((entry) => entry.isIntersecting)) return;
    previewObserver.disconnect();
    Promise.all([
      import('./unit-preview.js').then(({ initProductStudio }) => {
        unitPreview = initProductStudio({ reduced });
        window.__hochwald.unitPreview = unitPreview;
      }),
      import('./blueprint.js').then(({ initBlueprint }) => {
        blueprint = initBlueprint({
          canvas: document.getElementById('blueprint-canvas'),
          shell: document.querySelector('[data-blueprint]'),
          reduced,
        });
        if (blueprint) {
          if (pendingBlueprintModel) blueprint.setModel(pendingBlueprintModel);
          blueprint.setView('blueprint');
          window.__hochwald.blueprint = blueprint;
        }
      }),
    ]).catch((error) => console.warn('Product visualization unavailable:', error));
  }, { rootMargin: '80% 0px' });
  previewObserver.observe(models);
}

document.querySelectorAll('[data-blueprint-open]').forEach((button) => {
  button.addEventListener('click', () => {
    const model = button.dataset.blueprintOpen;
    pendingBlueprintModel = model;
    if (blueprint) {
      blueprint.setModel(model);
      blueprint.setView('blueprint');
    }
    document.getElementById('blaupause')?.scrollIntoView({ behavior: reduced ? 'auto' : 'smooth', block: 'start' });
  });
});

// Form demo.
const form = document.getElementById('anfrage');
const msg = document.getElementById('msg');
if (form && msg) {
  form.addEventListener('submit', (event) => {
    event.preventDefault();
    if (!form.reportValidity()) return;
    msg.textContent = 'Demo abgeschlossen. Es wurden keine Daten versendet.';
  });
  for (const control of form.elements) control.disabled = false;
  msg.textContent = '';
}

if (hasGsap) {
  if (!reduced) {
    document.documentElement.classList.add('reveal-ready');
    gsap.utils.toArray('.rv').forEach((element) => {
      gsap.to(element, {
        opacity: 1,
        y: 0,
        duration: .65,
        ease: 'power2.out',
        scrollTrigger: { trigger: element, start: 'top 88%', once: true },
      });
    });
  }

  if (fog && !reduced) {
    document.querySelectorAll('[data-fog]').forEach((section) => {
      ScrollTrigger.create({
        trigger: section,
        start: 'top 65%',
        end: 'bottom 35%',
        onEnter: () => fog.setDensity(Number(section.dataset.fog)),
        onEnterBack: () => fog.setDensity(Number(section.dataset.fog)),
      });
    });
  }

  addEventListener('load', () => ScrollTrigger.refresh(), { once: true });
  document.fonts?.ready.then(() => ScrollTrigger.refresh());
}

window.__hochwald = {
  scene,
  fog,
  calculator,
  unitPreview,
  blueprint,
  heroMedia,
  fireflies,
  cinematics,
  startScene,
  setHeatStep,
  setBuildingMode,
  tier: reduced ? 'reduced' : mobile ? 'mobile' : 'desktop',
  lenis,
};

addEventListener('pagehide', () => {
  heroMedia.dispose();
  fireflies.dispose();
  cinematics.dispose();
  fog?.dispose();
  scene?.dispose();
  unitPreview?.dispose();
  blueprint?.dispose();
  lenis?.destroy();
}, { once: true });