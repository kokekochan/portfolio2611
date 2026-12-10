(() => {
  const els = document.querySelectorAll('.rv, .card');
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (reduce || !('IntersectionObserver' in window)) {
    els.forEach(e => e.classList.add('in'));
  } else {
    const io = new IntersectionObserver((list) => {
      list.forEach(x => { if (x.isIntersecting) { x.target.classList.add('in'); io.unobserve(x.target); } });
    }, { threshold: 0.15 });
    els.forEach(e => io.observe(e));
  }

  const form = document.getElementById('anfrage');
  const msg = document.getElementById('msg');
  form.addEventListener('submit', (e) => {
    e.preventDefault();
    msg.textContent = 'Demo: Das Formular ist nicht verbunden. Es wurde nichts gesendet.';
  });
})();
