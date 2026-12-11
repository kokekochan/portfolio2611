const PALETTE = [
  [223, 255, 140],
  [255, 207, 116],
  [239, 255, 188],
];

export function initFireflies({ canvas, reduced = false } = {}) {
  if (!canvas) return { setPaused() {}, dispose() {} };
  const context = canvas.getContext('2d');
  if (!context) return { setPaused() {}, dispose() {} };

  let width = 1;
  let height = 1;
  let particles = [];
  let raf = 0;
  let last = 0;
  let paused = reduced;

  function createParticle(initial = false) {
    const bokeh = Math.random() < .09;
    return {
      x: Math.random(),
      y: initial ? Math.random() : 1.03 + Math.random() * .12,
      radius: bokeh ? 4 + Math.random() * 3 : .8 + Math.random() * 1.7,
      speed: .004 + Math.random() * .01,
      sway: 6 + Math.random() * 18,
      swayRate: .00018 + Math.random() * .00032,
      phase: Math.random() * Math.PI * 2,
      alpha: bokeh ? .05 + Math.random() * .1 : .12 + Math.random() * .42,
      color: PALETTE[Math.floor(Math.random() * PALETTE.length)],
      bokeh,
    };
  }

  function reset() {
    const count = innerWidth < 768 ? 18 : 34;
    particles = Array.from({ length: count }, () => createParticle(true));
  }

  function resize() {
    const ratio = Math.min(window.devicePixelRatio || 1, 2);
    width = Math.max(1, innerWidth);
    height = Math.max(1, innerHeight);
    canvas.width = Math.round(width * ratio);
    canvas.height = Math.round(height * ratio);
    context.setTransform(ratio, 0, 0, ratio, 0, 0);
    const expected = width < 768 ? 18 : 34;
    if (particles.length !== expected) reset();
    draw(performance.now());
  }

  function draw(time) {
    context.clearRect(0, 0, width, height);
    context.globalCompositeOperation = 'screen';
    for (const particle of particles) {
      const x = particle.x * width + Math.sin(time * particle.swayRate + particle.phase) * particle.sway;
      const y = particle.y * height;
      if (y < -30 || x < -40 || x > width + 40) continue;
      const pulse = Math.max(0.03, Math.min(.72, particle.alpha + Math.sin(time * .00065 + particle.phase) * particle.alpha * .42));
      const [r, g, b] = particle.color;
      const radius = particle.radius * (particle.bokeh ? 3.8 : 3.2);
      const glow = context.createRadialGradient(x, y, 0, x, y, radius);
      glow.addColorStop(0, `rgba(${r}, ${g}, ${b}, ${pulse})`);
      glow.addColorStop(.22, `rgba(${r}, ${g}, ${b}, ${pulse * .48})`);
      glow.addColorStop(1, `rgba(${r}, ${g}, ${b}, 0)`);
      context.fillStyle = glow;
      context.beginPath();
      context.arc(x, y, radius, 0, Math.PI * 2);
      context.fill();
      if (!particle.bokeh) {
        context.fillStyle = `rgba(${r}, ${g}, ${b}, ${Math.min(.82, pulse + .14)})`;
        context.beginPath();
        context.arc(x, y, particle.radius * .55, 0, Math.PI * 2);
        context.fill();
      }
    }
    context.globalCompositeOperation = 'source-over';
  }

  function frame(time) {
    raf = 0;
    if (paused || reduced || document.hidden) return;
    if (!last) last = time;
    const delta = Math.min(42, time - last);
    last = time;
    for (const particle of particles) {
      particle.y -= particle.speed * delta / height;
      if (particle.y < -.04) Object.assign(particle, createParticle(false));
    }
    draw(time);
    raf = requestAnimationFrame(frame);
  }

  function sync() {
    cancelAnimationFrame(raf);
    raf = 0;
    last = 0;
    if (!paused && !reduced && !document.hidden) raf = requestAnimationFrame(frame);
    else draw(performance.now());
  }

  function onVisibility() {
    sync();
  }

  addEventListener('resize', resize, { passive: true });
  document.addEventListener('visibilitychange', onVisibility);
  resize();
  sync();

  return {
    setPaused(value) {
      paused = Boolean(value);
      sync();
    },
    dispose() {
      cancelAnimationFrame(raf);
      removeEventListener('resize', resize);
      document.removeEventListener('visibilitychange', onVisibility);
    },
  };
}
