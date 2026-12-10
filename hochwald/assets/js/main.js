import { initFog } from './fog.js';
import { initCalculator } from './calculator.js';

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

const fog = initFog({ canvas: document.getElementById('fog'), mobile, reduced });
const calculator = initCalculator();
const sceneRoot = document.getElementById('haus-wrap');
const heatItems = [...document.querySelectorAll('[data-heat-step]')];
const cycleNodes = [...document.querySelectorAll('[data-cycle-node]')];
const chapterNumber = document.getElementById('scene-chapter');
let scene = null;
let unitPreview = null;
let lastHeatStep = -1;

function setHeatStep(index) {
  if (index === lastHeatStep) return;
  lastHeatStep = index;
  heatItems.forEach((item, i) => item.classList.toggle('is-active', i === index));
  cycleNodes.forEach((node, i) => node.classList.toggle('is-active', i === index));
  scene?.setHeatStep(index);
}

function sceneProgressFromRect() {
  if (!sceneRoot) return 0;
  const rect = sceneRoot.getBoundingClientRect();
  const distance = Math.max(1, sceneRoot.offsetHeight - innerHeight);
  return Math.max(0, Math.min(1, -rect.top / distance));
}

function updateSceneFromScroll(progress) {
  scene?.setProgress(progress);
  const heat = Math.max(0, Math.min(.999, (progress - .57) / .36));
  setHeatStep(Math.min(3, Math.floor(heat * 4)));
  if (chapterNumber) chapterNumber.textContent = progress > .53 ? '03' : '02';
}

function wireSceneScroll() {
  if (!scene) return;
  if (reduced) {
    updateSceneFromScroll(1);
    return;
  }
  if (hasGsap) {
    ScrollTrigger.create({
      trigger: sceneRoot,
      start: 'top top',
      end: 'bottom bottom',
      onUpdate: (self) => updateSceneFromScroll(self.progress),
    });
  } else if (!reduced) {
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

let scenePromise;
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

// Media loading and controls.
const heroVideo = document.getElementById('hero-video');
const installVideo = document.getElementById('install-video');
let installLoaded = false;
function loadInstall() {
  if (installLoaded || !installVideo) return;
  installLoaded = true;
  installVideo.querySelectorAll('source').forEach((source) => {
    source.src = source.dataset.src;
  });
  installVideo.load();
}
if (reduced) {
  heroVideo?.pause();
  heroVideo?.removeAttribute('autoplay');
  installVideo?.pause();
} else {
  if (heroVideo) {
    const heroObserver = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) heroVideo.play().catch(() => {});
        else heroVideo.pause();
      });
    }, { rootMargin: '10% 0px' });
    heroObserver.observe(document.querySelector('.hero'));
  }
  if (installVideo) {
    const mediaObserver = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          loadInstall();
          installVideo.play().catch(() => {});
        } else {
          installVideo.pause();
        }
      });
    }, { rootMargin: '70% 0px' });
    mediaObserver.observe(installVideo);
  }
}

document.querySelectorAll('[data-video-toggle]').forEach((button) => {
  const video = document.getElementById(button.dataset.videoToggle);
  if (!video) return;
  const update = () => {
    const paused = video.paused;
    const label = paused ? 'Video abspielen' : 'Video pausieren';
    button.textContent = label;
    button.setAttribute('aria-label', label);
  };
  button.addEventListener('click', () => {
    if (video.paused) {
      if (video === installVideo) loadInstall();
      video.play().catch(() => {});
    } else {
      video.pause();
    }
    update();
  });
  video.addEventListener('play', update);
  video.addEventListener('pause', update);
  update();
});

// Model previews load only when the model chapter approaches the viewport.
const models = document.getElementById('modelle');
if (models) {
  const previewObserver = new IntersectionObserver((entries) => {
    if (!entries.some((entry) => entry.isIntersecting)) return;
    previewObserver.disconnect();
    import('./unit-preview.js').then(({ initUnitPreview }) => {
      unitPreview = initUnitPreview({ reduced });
      window.__hochwald.unitPreview = unitPreview;
    }).catch((error) => console.warn('Unit preview unavailable:', error));
  }, { rootMargin: '80% 0px' });
  previewObserver.observe(models);
}

// Form and demo message.
const form = document.getElementById('anfrage');
const msg = document.getElementById('msg');
form?.addEventListener('submit', (event) => {
  event.preventDefault();
  if (!form.reportValidity()) return;
  msg.textContent = 'Demo: Das Formular ist nicht verbunden. Es wurden keine Daten gesendet.';
});

if (hasGsap) {
  if (!reduced) {
    document.documentElement.classList.add('reveal-ready');
    gsap.utils.toArray('.rv').forEach((element) => {
      gsap.to(element, {
        opacity: 1, y: 0, duration: .65, ease: 'power2.out',
        scrollTrigger: { trigger: element, start: 'top 88%', once: true },
      });
    });

    gsap.fromTo(heroVideo, {
      filter: 'blur(0px) saturate(.72) brightness(1)', scale: 1,
    }, {
      filter: 'blur(8px) saturate(.48) brightness(.5)', scale: 1.07,
      ease: 'none',
      scrollTrigger: { trigger: '.hero', start: 'top top', end: 'bottom top', scrub: true },
    });

    gsap.fromTo('#install-frame', {
      clipPath: 'inset(12% 9% 12% 9%)',
    }, {
      clipPath: 'inset(0% 0% 0% 0%)', ease: 'none',
      scrollTrigger: { trigger: '#install-frame', start: 'top 90%', end: 'top 20%', scrub: true },
    });
    gsap.fromTo(installVideo, { scale: 1.13 }, {
      scale: 1, ease: 'none',
      scrollTrigger: { trigger: '#install-frame', start: 'top 90%', end: 'top 20%', scrub: true },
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
  startScene,
  tier: reduced ? 'reduced' : mobile ? 'mobile' : 'desktop',
  lenis,
};