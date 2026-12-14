export const one = (selector, root=document) => root.querySelector(selector);
export const all = (selector, root=document) => Array.from(root.querySelectorAll(selector));
export const clamp = (x, a=0, b=1) => Math.min(b, Math.max(a, x));
export function ease(x) {
  const t = clamp(x);
  return t*t*t*(t*(t*6-15)+10);
}
const formats = new Map();
export function num(x, n=0) {
  if (!formats.has(n)) formats.set(n,new Intl.NumberFormat('de-DE',{ minimumFractionDigits:n, maximumFractionDigits:n }));
  return formats.get(n).format(Math.abs(x)<.5*10**-n ? 0 : x).replace('-','−');
}
export const unit = (value, units, n=0) => num(value,n)+' '+units;
export const temp = (value, n=1) => unit(value,'°C',n);
export const price = x => unit(x,'€');
export const two = n => String(n).padStart(2,'0');
export const pageData = () => JSON.parse(one('#page-data').textContent);
export const assets = () => document.documentElement.dataset.assets;
export const url = file => assets()+file;
export const read = async file => {
  const response = await fetch(url(file));
  if (!response.ok) throw new Error('Daten fehlen · '+file);
  return response.json();
};
export function choose(group, current) {
  for (const el of all('[data-choice]',group)) {
    const next=String(el.dataset.choice===String(current));
    if(el.getAttribute('aria-pressed')!==next)el.setAttribute('aria-pressed',next);
  }
}
export function delayFrame(fn) {
  let requested = false;
  return () => {
    if (requested) return;
    requested = true;
    requestAnimationFrame(() => {requested = false; fn()});
  };
}
export function reduced() {return matchMedia('(prefers-reduced-motion: reduce)').matches}
export function observe(element, f, margin='0px') {
  const observer = new IntersectionObserver(entries=>f(entries.at(-1).isIntersecting), {rootMargin: margin});
  observer.observe(element);
  return observer;
}
export function soundAt(installation, site, level) {
  const [x,y,z] = installation.window;
  const r = Math.hypot(x-site.center[0],y-site.center[1],z-installation.sourceHeight)/1000;
  return {r, db:level+10*Math.log10(site.q/(4*Math.PI*r*r))};
}
