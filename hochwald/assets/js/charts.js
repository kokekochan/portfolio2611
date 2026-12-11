const NS = 'http://www.w3.org/2000/svg';
const euro = new Intl.NumberFormat('de-DE', { style: 'currency', currency: 'EUR', maximumFractionDigits: 0 });
const number = new Intl.NumberFormat('de-DE', { maximumFractionDigits: 0 });

function node(tag, attrs = {}, text) {
  const element = document.createElementNS(NS, tag);
  for (const [key, value] of Object.entries(attrs)) element.setAttribute(key, String(value));
  if (text !== undefined) element.textContent = text;
  return element;
}

function niceMax(value) {
  if (value <= 0) return 1;
  const raw = value * 1.12;
  const power = 10 ** Math.floor(Math.log10(raw));
  return Math.ceil(raw / power * 2) / 2 * power;
}

function linePath(points) {
  return points.map(([x, y], index) => `${index ? 'L' : 'M'}${x.toFixed(1)},${y.toFixed(1)}`).join(' ');
}

function grid(svg, { left, right, top, bottom, width, height, yMax, yTicks = 4, xTicks = [] }) {
  const baseline = height - bottom;
  const plotHeight = baseline - top;
  for (let i = 0; i <= yTicks; i++) {
    const y = baseline - plotHeight * i / yTicks;
    svg.append(node('line', { x1: left, x2: width - right, y1: y, y2: y, class: 'chart-grid-line' }));
    svg.append(node('text', { x: left - 10, y: y + 4, 'text-anchor': 'end', class: 'chart-axis-text' }, number.format(yMax * i / yTicks)));
  }
  for (const tick of xTicks) {
    svg.append(node('text', { x: tick.x, y: baseline + 26, 'text-anchor': 'middle', class: 'chart-axis-text' }, tick.label));
  }
}

function renderBars(result, animate) {
  const svg = document.getElementById('cost-bars');
  if (!svg) return;
  svg.replaceChildren();
  const W = 440, H = 260, left = 58, right = 18, top = 28, bottom = 42;
  const plotW = W - left - right, plotH = H - top - bottom, base = top + plotH;
  const yMax = niceMax(Math.max(result.costOld, result.costHP));
  grid(svg, { left, right, top, bottom, width: W, height: H, yMax, yTicks: 4 });
  svg.append(node('text', { x: left, y: 12, class: 'chart-axis-text' }, 'EUR / Jahr'));
  const values = [
    { value: result.costOld, label: 'Heute', className: 'bar-old' },
    { value: result.costHP, label: 'HW', className: 'bar-new' },
  ];
  values.forEach((item, index) => {
    const barWidth = Math.min(82, plotW * .2);
    const x = left + plotW * (.29 + index * .43) - barWidth / 2;
    const height = plotH * item.value / yMax;
    const y = base - height;
    const rect = node('rect', { x, y, width: barWidth, height, class: item.className, rx: 0 });
    svg.append(rect);
    svg.append(node('text', { x: x + barWidth / 2, y: Math.max(16, y - 10), 'text-anchor': 'middle', class: 'chart-value-text' }, euro.format(item.value)));
    svg.append(node('text', { x: x + barWidth / 2, y: base + 25, 'text-anchor': 'middle', class: 'chart-axis-text' }, item.label));
    if (animate && window.gsap && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
      window.gsap.fromTo(rect, { attr: { height: 0, y: base } }, { attr: { height, y }, duration: .6, ease: 'power2.out' });
    }
  });
  svg.setAttribute('aria-label', `Jährliche Energiekosten: heute ${euro.format(result.costOld)}, Wärmepumpe ${euro.format(result.costHP)}.`);
}

function renderLines(result, animate) {
  const svg = document.getElementById('cost-lines');
  if (!svg) return;
  svg.replaceChildren();
  const W = 880, H = 330, left = 64, right = 26, top = 32, bottom = 48;
  const plotW = W - left - right, plotH = H - top - bottom, base = top + plotH;
  const yMax = niceMax(Math.max(...result.oldSeries, ...result.hpSeries));
  const x = (year) => left + plotW * year / 20;
  const y = (value) => base - plotH * value / yMax;
  const xTicks = [0, 5, 10, 15, 20].map((year) => ({ x: x(year), label: `${year} J.` }));
  grid(svg, { left, right, top, bottom, width: W, height: H, yMax, yTicks: 4, xTicks });
  svg.append(node('text', { x: left, y: 14, class: 'chart-axis-text' }, 'kumulierte Kosten in EUR'));

  const defs = node('defs');
  const gradient = node('linearGradient', { id: 'hp-area', x1: 0, y1: 0, x2: 0, y2: 1 });
  gradient.append(node('stop', { offset: '0%', 'stop-color': '#4fe08f', 'stop-opacity': '.2' }));
  gradient.append(node('stop', { offset: '100%', 'stop-color': '#4fe08f', 'stop-opacity': '0' }));
  defs.append(gradient);
  svg.append(defs);

  const oldPoints = result.oldSeries.map((value, year) => [x(year), y(value)]);
  const hpPoints = result.hpSeries.map((value, year) => [x(year), y(value)]);
  const area = `${linePath(hpPoints)} L${x(20)},${base} L${x(0)},${base} Z`;
  svg.append(node('path', { d: area, fill: 'url(#hp-area)', stroke: 'none' }));
  const oldPath = node('path', { d: linePath(oldPoints), class: 'line-old' });
  const hpPath = node('path', { d: linePath(hpPoints), class: 'line-new' });
  svg.append(oldPath, hpPath);

  if (result.breakEvenYear !== null) {
    const index = result.breakEvenYear;
    svg.append(node('circle', { cx: x(index), cy: y(result.hpSeries[index]), r: 6, fill: '#f3f5f2', stroke: '#4fe08f', 'stroke-width': 3 }));
    svg.append(node('text', { x: Math.min(x(index) + 12, W - 130), y: y(result.hpSeries[index]) - 14, class: 'chart-value-text' }, `Jahr ${index}`));
  }
  svg.append(node('text', { x: x(20), y: y(result.oldSeries[20]) - 12, 'text-anchor': 'end', class: 'chart-axis-text' }, euro.format(result.oldSeries[20])));
  svg.append(node('text', { x: x(20), y: y(result.hpSeries[20]) + 22, 'text-anchor': 'end', class: 'chart-value-text' }, euro.format(result.hpSeries[20])));

  if (animate && window.gsap && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
    for (const path of [oldPath, hpPath]) {
      const length = path.getTotalLength();
      window.gsap.fromTo(path, { strokeDasharray: length, strokeDashoffset: length }, { strokeDashoffset: 0, duration: .9, ease: 'power2.out' });
    }
  }
  svg.setAttribute('aria-label', `Kumulierte Kosten nach zwanzig Jahren: heute ${euro.format(result.oldSeries[20])}, Wärmepumpe ${euro.format(result.hpSeries[20])}.`);
}

function renderRing(result, animate) {
  const svg = document.getElementById('co2-ring');
  if (!svg) return;
  svg.replaceChildren();
  const center = 130, radius = 90, circumference = 2 * Math.PI * radius;
  const reduction = result.co2Old > 0 ? Math.max(0, 1 - result.co2HP / result.co2Old) : 0;
  svg.append(node('circle', { cx: center, cy: center, r: radius, class: 'ring-track' }));
  svg.append(node('circle', { cx: center, cy: center, r: radius, class: 'ring-old', 'stroke-dasharray': `${circumference} ${circumference}`, transform: `rotate(-90 ${center} ${center})` }));
  const ring = node('circle', {
    cx: center, cy: center, r: radius, class: 'ring-new',
    'stroke-dasharray': `${circumference * reduction} ${circumference}`,
    transform: `rotate(-90 ${center} ${center})`,
  });
  svg.append(ring);
  svg.append(node('text', { x: center, y: 126, 'text-anchor': 'middle', class: 'chart-value-text', style: 'font-size:30px;fill:#4fe08f' }, `−${Math.round(reduction * 100)} %`));
  svg.append(node('text', { x: center, y: 153, 'text-anchor': 'middle', class: 'chart-axis-text' }, 'CO₂ pro Jahr'));
  svg.append(node('text', { x: center, y: 178, 'text-anchor': 'middle', class: 'chart-axis-text' }, `${number.format(result.co2HP)} kg statt ${number.format(result.co2Old)} kg`));
  if (animate && window.gsap && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
    window.gsap.fromTo(ring, { attr: { 'stroke-dasharray': `0 ${circumference}` } }, { attr: { 'stroke-dasharray': `${circumference * reduction} ${circumference}` }, duration: .8, ease: 'power2.out' });
  }
  svg.setAttribute('aria-label', `CO₂-Ausstoß: heute ${number.format(result.co2Old)} Kilogramm pro Jahr, Wärmepumpe ${number.format(result.co2HP)} Kilogramm. Reduktion ${Math.round(reduction * 100)} Prozent.`);
}

export function renderCharts(result, { animate = true } = {}) {
  renderBars(result, animate);
  renderLines(result, animate);
  renderRing(result, animate);
}
