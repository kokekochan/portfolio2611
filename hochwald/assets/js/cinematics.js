export function initCinematics({ reduced = false, gsap, ScrollTrigger } = {}) {
  if (reduced || !gsap || !ScrollTrigger) return { dispose() {} };
  const triggers = [];
  const animations = [];

  document.querySelectorAll('[data-cinema]').forEach((section) => {
    const media = section.querySelector('[data-cinema-media]');
    const foreground = section.querySelector('[data-cinema-foreground]');
    const content = section.querySelector('[data-cinema-content]');
    if (media) {
      const tween = gsap.fromTo(media, {
        scale: 1.09,
        yPercent: -2.5,
      }, {
        scale: 1.01,
        yPercent: 2.5,
        ease: 'none',
        scrollTrigger: {
          trigger: section,
          start: 'top bottom',
          end: 'bottom top',
          scrub: .65,
        },
      });
      animations.push(tween);
      if (tween.scrollTrigger) triggers.push(tween.scrollTrigger);
    }
    if (foreground) {
      const tween = gsap.fromTo(foreground, { yPercent: -5 }, {
        yPercent: 7,
        ease: 'none',
        scrollTrigger: {
          trigger: section,
          start: 'top bottom',
          end: 'bottom top',
          scrub: .8,
        },
      });
      animations.push(tween);
      if (tween.scrollTrigger) triggers.push(tween.scrollTrigger);
    }
    if (content) {
      const tween = gsap.fromTo(content, { opacity: .72, y: 18 }, {
        opacity: 1,
        y: 0,
        duration: .8,
        ease: 'power2.out',
        scrollTrigger: {
          trigger: section,
          start: 'top 72%',
          once: true,
        },
      });
      animations.push(tween);
      if (tween.scrollTrigger) triggers.push(tween.scrollTrigger);
    }
  });

  return {
    dispose() {
      triggers.forEach((trigger) => trigger.kill());
      animations.forEach((animation) => animation.kill());
    },
  };
}
