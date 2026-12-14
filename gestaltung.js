// The file stores exact stitch counts and simplified paths for each run.
(() => {
  const proof = document.querySelector('#reverse .proof');
  const data = window.HEINE_SNAKE;
  const canvas = proof.querySelector('canvas');
  const ctx = canvas.getContext('2d');
  if (!data || !ctx) return;
  const slider = proof.querySelector('#stitch');
  const play = proof.querySelector('#play');
  const seam = proof.querySelector('#seam');
  const output = proof.querySelector('output');
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  const total = data.counts.sew;
  const fmt = n => n.toLocaleString('de-DE');
  const starts = [];
  let sews = 0, jumps = 0;
  const runs = data.segs.map(([thread, before, count, x, y, ...deltas]) => {
    const start = sews;
    if (starts[thread] === undefined) starts[thread] = start + 1;
    sews += count;
    jumps += before;
    const points = [x, y];
    for (let i = 0; i < deltas.length; i += 2) points.push(x += deltas[i], y += deltas[i + 1]);
    return { start, count, thread, jumps, points };
  });
  const ends = starts.map((_, i) => starts[i + 1] ? starts[i + 1] - 1 : total);
  let timer, pending, announced = -Infinity;
  slider.max = total;
  const chips = data.threads.map(({ name, real }, index) => {
    const chip = document.createElement('button');
    chip.type = 'button';
    chip.style.setProperty('--swatch', real);
    chip.textContent = 'Faden ' + (index + 1) + ' · ' + name;
    chip.addEventListener('click', () => seek(starts[index]));
    proof.querySelector('.ax-threads').append(chip);
    return chip;
  });

  function compare(value) {
    const pct = Math.max(0, Math.min(100, Math.round(value)));
    proof.classList.toggle('ax-partial', pct === 0 && +slider.value < total);
    proof.style.setProperty('--seam', pct + '%');
    seam.setAttribute('aria-valuenow', pct);
    seam.setAttribute('aria-valuetext', pct + ' Prozent Vorlage, ' + (100 - pct) + ' Prozent Stichbild');
  }

  function announce(text) {
    clearTimeout(pending);
    const delay = 510 - (performance.now() - announced);
    if (delay > 0) pending = setTimeout(() => announce(text), delay);
    else if (output.value !== text) {
      output.value = text;
      announced = performance.now();
    }
  }

  function draw(n) {
    slider.value = n;
    ctx.clearRect(0, 0, data.w, data.h);
    let current = 0, markers = 0;
    for (const { start, count, thread, jumps, points } of runs) {
      if (n <= start) break;
      current = thread;
      markers = jumps;
      const progress = Math.min(1, (n - start) / count);
      const end = Math.ceil((points.length / 2 - 1) * progress) * 2;
      ctx.strokeStyle = data.threads[thread].real;
      ctx.beginPath();
      ctx.moveTo(points[0], points[1]);
      for (let i = 2; i <= end; i += 2) ctx.lineTo(points[i], points[i + 1]);
      ctx.stroke();
    }
    chips.forEach((chip, i) => {
      if (i === current) chip.setAttribute('aria-current', 'true');
      else chip.removeAttribute('aria-current');
    });
    const text = 'Stich ' + fmt(n) + ' von ' + fmt(total) + ' · Faden ' + (current + 1) + ' von ' + chips.length;
    slider.setAttribute('aria-valuetext', text + ' · ' + data.threads[current].name);
    // Consecutive jumps were collapsed by the export. Never extrapolate a jump count.
    announce(text + (n === total ? ' · ' + data.counts.jump + ' Sprünge' :
      ' · Sprungfolgen ' + markers + ' von ' + jumps));
  }

  function resize() {
    const scale = Math.min(devicePixelRatio || 1, 2);
    canvas.width = Math.round(canvas.clientWidth * scale);
    canvas.height = Math.round(canvas.clientHeight * scale);
    ctx.scale(canvas.width / data.w, canvas.height / data.h);
    ctx.lineWidth = 3;
    ctx.lineJoin = 'round';
    draw(+slider.value);
  }

  function stop() {
    clearInterval(timer);
    timer = null;
    play.textContent = 'Sticken';
  }
  function seek(n) {
    stop();
    draw(n);
    compare(n === total ? 50 : 0);
  }
  play.addEventListener('click', () => {
    if (timer) return stop();
    if (motion.matches) return seek(ends.find(n => n > +slider.value) ?? ends[0]);
    if (+slider.value === total) draw(0);
    compare(0);
    play.textContent = 'Anhalten';
    timer = setInterval(() => {
      const next = +slider.value + 480;
      if (next >= total) seek(total);
      else draw(next);
    }, 80);
  });
  proof.querySelector('#restart').addEventListener('click', () => seek(0));
  slider.addEventListener('input', () => seek(+slider.value));
  seam.addEventListener('keydown', event => {
    const pct = +seam.getAttribute('aria-valuenow');
    const keys = { Home: 0, End: 100, ArrowRight: pct + 5, ArrowUp: pct + 5, ArrowLeft: pct - 5, ArrowDown: pct - 5 };
    if (!(event.key in keys)) return;
    event.preventDefault();
    stop();
    compare(keys[event.key]);
  });
  function drag(event) {
    if (!seam.hasPointerCapture(event.pointerId)) return;
    const box = canvas.getBoundingClientRect();
    compare(100 * (event.clientX - box.left) / box.width);
  }
  seam.addEventListener('pointerdown', event => {
    if (event.button !== 0 || !event.isPrimary) return;
    stop();
    seam.setPointerCapture(event.pointerId);
    drag(event);
  });
  seam.addEventListener('pointermove', drag);
  document.addEventListener('visibilitychange', () => { if (document.hidden) stop(); });
  motion.addEventListener('change', stop);
  new IntersectionObserver(([entry]) => { if (!entry.isIntersecting) stop(); }).observe(canvas);
  new ResizeObserver(resize).observe(canvas);
  compare(50);
  resize();
})();

// Adapt the shared workbench's generated readouts only inside this page.
(() => {
  const panel = document.querySelector('#heine-ui-mockup');
  const inspector = panel.querySelector('[data-heine-inspector]');
  const status = panel.querySelector('[data-heine-status]');
  const tools = [...panel.querySelectorAll('[data-heine-toggle]')];
  new MutationObserver(() => {
    const labels = panel.querySelectorAll('dd, svg text');
    for (const label of labels) {
      if (label.childElementCount) continue;
      const text = label.textContent.replace(/(\d) mm\b/gi, '$1 mm').replace('WEISS', 'Weiß');
      if (text !== label.textContent) label.textContent = text;
    }
    const hidden = tools.filter(button => button.getAttribute('aria-pressed') === 'false'
      && button.dataset.heineToggle !== 'thread');
    if (hidden.length && !panel.querySelector('[data-heine-toggle="thread"][aria-pressed="true"]')) {
      status.append(' · Ausgeblendet: ' + hidden.map(button => button.textContent).join(', '));
    }
  }).observe(inspector, { childList: true });
})();

// Keep the active tab visible on narrow screens without moving the document.
(() => {
  const tabs = document.querySelector('.pb-tabs');
  function reveal(link) {
    if (!link || tabs.scrollWidth <= tabs.clientWidth) return;
    const rect = link.getBoundingClientRect(), box = tabs.getBoundingClientRect();
    if (rect.left < box.left || rect.right > box.right) {
      tabs.scrollLeft += rect.left - box.left - (box.width - rect.width) / 2;
    }
  }
  function revealCurrent() {
    reveal(tabs.querySelector('[aria-current]'));
  }
  tabs.addEventListener('focusin', event => {
    if (event.target.matches(':focus-visible')) reveal(event.target);
  });
  new MutationObserver(revealCurrent).observe(tabs, {
    subtree: true, attributes: true, attributeFilter: ['aria-current']
  });
  new ResizeObserver(revealCurrent).observe(tabs);

  // Bookmarks can point to the demo wrapper or to a control inside a folded panel.
  const demo = document.querySelector('.scheda-fold');
  function openLinkedPanel() {
    if (!location.hash) return;
    const target = document.getElementById(location.hash.slice(1));
    const panel = target === demo.parentElement ? demo : target?.closest('main details');
    if (panel) panel.open = true;
  }
  openLinkedPanel();
  window.addEventListener('hashchange', openLinkedPanel);
  document.querySelector('a[href="#scheda-demo"]').addEventListener('click', () => {
    demo.open = true;
  }, true);

  // The shared catalogue writes several lines per second. Announce only the result.
  const log = document.querySelector('[data-demo-log]');
  const result = document.getElementById('scheda-result');
  let pending;
  new MutationObserver(() => {
    const query = log.querySelector('.pb-term__line--cmd');
    if (query) query.firstChild.data = query.textContent.replace(/^suche "(.*)"$/, 'suche „$1“');
    clearTimeout(pending);
    pending = setTimeout(() => {
      result.textContent = log.lastElementChild?.textContent || '';
    }, 550);
  }).observe(log, { childList: true });
})();

// The shared scroll spy owns the current room, folio and progress rail.
(() => {
  const bar = document.querySelector('.pb-toolbar');
  const plan = document.getElementById('saalplan');
  const summary = plan.querySelector('summary');
  const links = [...plan.querySelectorAll('a')];
  function syncPlan() {
    const current = bar.querySelector('[aria-current]');
    const sheet = current && document.getElementById(current.hash.slice(1));
    plan.querySelector('.ax-place').textContent = sheet?.dataset.folio.replace(/^Raum /, '') || '';
    for (const link of links) {
      if (link.hash === current?.hash) link.setAttribute('aria-current', 'location');
      else link.removeAttribute('aria-current');
    }
  }
  syncPlan();
  new MutationObserver(syncPlan).observe(bar, {
    attributes: true, subtree: true, attributeFilter: ['aria-current']
  });
  document.querySelector('[href="#saalplan"]').addEventListener('click', event => {
    event.preventDefault();
    event.stopPropagation();
    plan.open = true;
    plan.querySelector('[aria-current]').focus({ preventScroll: true });
  }, true);
  document.addEventListener('keydown', event => {
    if (event.key === 'Escape' && plan.open) {
      plan.open = false;
      summary.focus({ preventScroll: true });
    }
  });
  document.addEventListener('pointerdown', event => {
    if (!plan.contains(event.target)) plan.open = false;
  });
  document.addEventListener('focusin', event => {
    if (!plan.contains(event.target)) plan.open = false;
  });
  document.addEventListener('click', event => {
    const link = event.target.closest('a[href^="#"]');
    if (!link) return;
    const target = document.getElementById(link.hash.slice(1));
    if (!target) return;
    // PB scrolls to the natural offset. Our toolbar stays sticky on phones, too.
    if (innerWidth <= 760) window.scrollBy(0, target.getBoundingClientRect().top - bar.offsetHeight);
    if (plan.contains(link) || link.matches('.ax-skip')) {
      plan.open = false;
      target.focus({ preventScroll: true });
    }
  });
})();

// A focused child document does not always trigger :focus-within on its host.
// These additions apply only to the same-origin installations in this exhibition.
for (const frame of document.querySelectorAll('.tl-frame iframe, .akte-frame iframe')) {
  const wrapper = frame.parentElement;
  const station = wrapper.matches('.akte-frame');
  // The station LED can start blinking before its own scripts finish loading.
  if (station) frame.classList.add('ax-preparing');
  function markFrame() {
    const doc = frame.contentDocument;
    if (doc?.URL === 'about:blank') return;
    frame.classList.remove('ax-preparing');
    if (!doc?.head) return;
    doc.addEventListener('focusin', () => wrapper.classList.add('ax-focused'));
    doc.addEventListener('focusout', () => wrapper.classList.remove('ax-focused'));
    if (station) {
      // The station scales its whole 1360 px stage, including the outline.
      const style = doc.createElement('style');
      style.textContent = `.stage :focus-visible {
        outline: max(2px, calc(2.5px / var(--s, 1))) solid #ece6da !important;
        outline-offset: min(-2px, calc(-2.5px / var(--s, 1))) !important;
      }
      @media (prefers-reduced-motion: reduce) {
        .stage *, .stage *::before, .stage *::after { animation: none !important; transition: none !important; }
      }`;
      doc.head.append(style);
    }
  }
  frame.addEventListener('load', markFrame);
  if (frame.contentDocument?.readyState === 'complete') markFrame();
}

// 02 · Four words for the exhibition; archive images are separate.
(() => {
  const room = document.getElementById('dazibao');
  const title = room.querySelector('.ax-bao-toggle');
  const [hanziTitle, pinyinTitle] = title.querySelectorAll('span');
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  let titleChangedByUser = false;
  function flipTitle() {
    const pinyin = title.getAttribute('aria-pressed') !== 'true';
    title.setAttribute('aria-pressed', String(pinyin));
    hanziTitle.hidden = pinyin;
    pinyinTitle.hidden = !pinyin;
    title.classList.remove('ax-title-flip');
    if (!motion.matches) {
      void title.offsetWidth;
      title.classList.add('ax-title-flip');
    }
  }
  title.addEventListener('click', () => { titleChangedByUser = true; flipTitle(); });
  if ('IntersectionObserver' in window && !motion.matches) {
    const observeTitle = new IntersectionObserver(entries => {
      if (!entries.some(entry => entry.isIntersecting)) return;
      observeTitle.disconnect();
      setTimeout(() => { if (!titleChangedByUser && !motion.matches) flipTitle(); }, 950);
    }, { threshold: .6 });
    observeTitle.observe(title);
  }
  const glyphs = [...room.querySelectorAll('.ax-bao-characters button')];
  const readingLine = room.querySelector('.ax-bao-reading');
  for (const glyph of glyphs) glyph.addEventListener('click', () => {
    glyphs.forEach(button => button.setAttribute('aria-pressed', String(button === glyph)));
    readingLine.children[0].textContent = glyph.dataset.reading;
    readingLine.children[1].textContent = glyph.dataset.word;
  });
  const locale = room.querySelector('#ax-locale');
  const photos = room.querySelectorAll('[data-locale]');
  function chooseLanguage() {
    for (const photo of photos) photo.hidden = photo.dataset.locale !== locale.value;
    locale.dir = locale.value === 'ar' ? 'rtl' : 'ltr';
  }
  locale.addEventListener('change', chooseLanguage);
  chooseLanguage();

  const words = [
    ['熊猫', 'xióngmāo', 'Panda'],
    ['读书', 'dúshū', 'lesen'],
    ['中文', 'Zhōngwén', 'Chinesisch'],
    ['学习', 'xuéxí', 'lernen']
  ];
  const lesson = room.querySelector('.ax-lesson');
  const reveal = lesson.querySelector('.ax-reveal');
  const answer = lesson.querySelector('.ax-answer');
  const panda = lesson.querySelector('img');
  const reading = panda.alt;
  let index = 0;
  if ('speechSynthesis' in window && 'SpeechSynthesisUtterance' in window) {
    const controls = [...lesson.querySelectorAll('.ax-bao-audio')];
    const synth = window.speechSynthesis;
    const voice = () => synth.getVoices().find(v => v.localService &&
      /^(cmn|zh(?:[-_](?:CN|SG|Hans|TW))?)$/i.test(v.lang));
    function reflectVoice() { for (const control of controls) control.hidden = !voice(); }
    synth.addEventListener('voiceschanged', reflectVoice);
    reflectVoice();
    for (const control of controls) control.addEventListener('click', () => {
      const currentVoice = voice();
      if (!currentVoice) return;
      const utterance = new SpeechSynthesisUtterance(words[index][0]);
      utterance.voice = currentVoice;
      utterance.lang = currentVoice.lang;
      utterance.rate = 'slow' in control.dataset ? .7 : 1;
      synth.cancel();
      synth.speak(utterance);
    });
  }
  reveal.addEventListener('click', () => {
    const solved = lesson.classList.toggle('ax-solved');
    if (!solved) {
      index = (index + 1) % words.length;
      lesson.querySelector('#ax-word-n').textContent = index + 1;
      lesson.querySelector('.ax-hanzi').textContent = words[index][0];
      lesson.querySelector('.ax-pinyin').textContent = words[index][1];
    }
    answer.textContent = solved ? words[index][2] : '';
    panda.alt = solved ? 'Bao salutiert.' : reading;
    reveal.textContent = solved ? 'Weiter →' : 'Auflösen';
  });
})();

// 05 · RBJ peaking filters. Ten bands from the Linux app’s Custom preset at 48 kHz.
(() => {
  const frequencies = [32, 64, 125, 250, 500, 1000, 2000, 4000, 8000, 16000];
  const initial = [3.5, 2.5, -1.5, -4.5, -3.5, -1, 2, 4, 4.5, 2];
  const rate = 48000, q = 1.41;
  function response(gains, preamp, bypass) {
    if (bypass) return () => 0;
    // Divide the transfer function by exp(-iw) before taking magnitudes.
    const filters = frequencies.map((hz, i) => {
      const w = 2 * Math.PI * hz / rate;
      const alpha = Math.sin(w) / (2 * q);
      const a = 10 ** (gains[i] / 40);
      return [Math.cos(w), alpha * a, alpha / a];
    });
    return hz => {
      const w = 2 * Math.PI * hz / rate;
      const real = Math.cos(w), imaginary = Math.sin(w);
      let db = preamp;
      for (const [center, b, a] of filters) {
        const d2 = (real - center) ** 2;
        db += 10 * Math.log10((d2 + (b * imaginary) ** 2) / (d2 + (a * imaginary) ** 2));
      }
      return db;
    };
  }
  const room = document.getElementById('peacepipe');
  const chart = room.querySelector('.ax-chart');
  const panel = room.querySelector('.ax-panel');
  const plot = room.querySelector('.ax-plot');
  const narrow = matchMedia('(max-width: 900px)');
  function orderControls() {
    // Keep Tab order and reading order in sync with the mobile drawing.
    if (narrow.matches) panel.before(plot);
    else panel.after(plot);
  }
  orderControls();
  narrow.addEventListener('change', orderControls);
  const curve = room.querySelector('#eq-curve');
  const scale = room.querySelector('#eq-scale');
  const toggle = room.querySelector('#eq-toggle');
  const dbLabel = new Intl.NumberFormat('de-DE', {
    signDisplay: 'exceptZero', minimumFractionDigits: 1, maximumFractionDigits: 1
  });
  const units = hz => (hz >= 1000 ? hz / 1000 + ' kHz' : hz + ' Hz');
  const step = 0.5;
  let bypass = false, drag = null;

  function makeSlider(name, value) {
    const row = document.createElement('label');
    const label = document.createElement('span');
    const input = document.createElement('input');
    const display = document.createElement('span');
    label.textContent = name;
    if (name === 'Preamp') label.lang = 'en';
    display.setAttribute('aria-hidden', 'true');
    Object.assign(input, { type: 'range', min: -12, max: 12, step, defaultValue: value });
    input.addEventListener('input', render);
    row.append(label, input, display);
    room.querySelector('.ax-controls').append(row);
    return input;
  }
  const preamp = makeSlider('Preamp', 12);
  const sliders = initial.map((value, i) => makeSlider(units(frequencies[i]), value));
  const handles = sliders.map((input, i) => {
    const knob = document.createElement('div');
    knob.className = 'ax-knob';
    knob.tabIndex = 0;
    knob.setAttribute('role', 'slider');
    knob.setAttribute('aria-label', units(frequencies[i]));
    knob.setAttribute('aria-orientation', 'vertical');
    knob.setAttribute('aria-valuemin', input.min);
    knob.setAttribute('aria-valuemax', input.max);
    knob.addEventListener('keydown', event => {
      const gain = +input.value;
      const keys = { ArrowUp: gain + step, ArrowRight: gain + step,
        ArrowDown: gain - step, ArrowLeft: gain - step, Home: +input.min, End: +input.max };
      if (!(event.key in keys)) return;
      event.preventDefault();
      input.value = keys[event.key];
      render();
    });
    knob.addEventListener('pointerdown', event => {
      if (!event.isPrimary || event.button !== 0 || bypass) return;
      knob.setPointerCapture(event.pointerId);
      drag = { top: event.clientY, start: +input.value, span, pixels: chart.clientHeight - 60 };
    });
    knob.addEventListener('pointermove', event => {
      if (!drag || !knob.hasPointerCapture(event.pointerId)) return;
      const delta = (drag.top - event.clientY) * 2 * drag.span / drag.pixels;
      input.value = Math.round((drag.start + delta) / step) * step;
      render();
    });
    knob.addEventListener('lostpointercapture', () => { drag = null; render(); });
    chart.append(knob);
    return knob;
  });

  function tick(tag, attrs, text) {
    const el = document.createElementNS('http://www.w3.org/2000/svg', tag);
    for (const [key, val] of Object.entries(attrs)) el.setAttribute(key, val);
    if (text) el.textContent = text;
    scale.append(el);
  }
  let span = 15, previousScale;
  function render() {
    const gain = sliders.map(input => +input.value);
    const db = response(gain, +preamp.value, bypass);
    const w = chart.clientWidth, h = chart.clientHeight;
    if (!w || !h) return;
    const left = 38, right = w - 24, bottom = h - 36, top = 24;
    const x = hz => left + Math.log10(hz / 20) / 3 * (right - left);
    const y = level => (top + bottom) / 2 - level * (bottom - top) / (span * 2);
    const values = Array.from({ length: 301 }, (_, i) => db(20 * 10 ** (i / 100)));
    span = Math.max(15, 5 * Math.ceil(Math.max(...values.map(Math.abs)) / 5));
    const key = [w, h, span].join('/');
    if (key !== previousScale) {
      previousScale = key;
      scale.replaceChildren();
      for (const hz of [20, 50, 100, 200, 500, 1000, 2000, 5000, 10000, 20000]) {
        const major = [20, 100, 1000, 10000, 20000].includes(hz);
        tick('line', { x1: x(hz), x2: x(hz), y1: top, y2: bottom, opacity: major ? .4 : .14 });
        if (major || w > 590) {
          tick('text', { x: x(hz), y: h - 11, 'text-anchor': 'middle' }, hz < 1000 ? hz : hz / 1000 + 'k');
        }
      }
      const stride = span > 20 || h < 300 ? 10 : 5;
      for (let d = -span; d <= span; d += 5) {
        tick('line', { x1: left, x2: right, y1: y(d), y2: y(d), opacity: d ? .22 : .8 });
        if (d % stride === 0 || Math.abs(d) === span) {
          tick('text', { x: left - 8, y: y(d) + 4, 'text-anchor': 'end' }, (d > 0 ? '+' : '') + d);
        }
      }
      tick('text', { x: 8, y: 12 }, 'dB');
    }
    curve.setAttribute('d', values.map((v, i) =>
      (i ? 'L' : 'M') + (left + i / 300 * (right - left)).toFixed(2) + ',' + y(v).toFixed(2)).join(''));
    for (const input of [preamp, ...sliders]) {
      const text = dbLabel.format(+input.value) + ' dB';
      input.nextElementSibling.textContent = text;
      input.setAttribute('aria-valuetext', text);
    }
    handles.forEach((knob, i) => {
      const hz = frequencies[i];
      knob.style.left = x(hz) + 'px';
      knob.style.top = y(db(hz)) + 'px';
      knob.setAttribute('aria-valuenow', gain[i]);
      knob.setAttribute('aria-valuetext', sliders[i].getAttribute('aria-valuetext'));
      knob.hidden = bypass;
    });
    toggle.setAttribute('aria-pressed', String(!bypass));
    toggle.textContent = bypass ? 'EQ OFF' : 'EQ ON';
  }
  toggle.addEventListener('click', () => { bypass = !bypass; render(); });
  room.querySelector('#eq-reset').addEventListener('click', () => {
    bypass = false;
    for (const input of [preamp, ...sliders]) input.value = input.defaultValue;
    render();
  });
  room.querySelector('details').addEventListener('toggle', render);
  new ResizeObserver(render).observe(chart);
  render();
})();

// Open the full resolution source, even if a small srcset was used on a phone.
(() => {
  const viewer = document.querySelector('.ax-viewer');
  const caption = viewer.querySelector('strong');
  const viewport = viewer.querySelector('[role=region]');
  const zoom = viewer.querySelector('[aria-pressed]');

  function setZoom(active) {
    zoom.setAttribute('aria-pressed', String(active));
    viewer.classList.toggle('ax-natural', active);
    viewport.scrollTo(0, 0);
  }
  for (const button of document.querySelectorAll('[data-enlarge]')) {
    button.addEventListener('click', () => {
      const source = button.querySelector('img:not([hidden])');
      const full = new Image();
      full.src = source.src;
      full.alt = source.alt;
      full.lang = source.lang || document.documentElement.lang;
      full.dir = source.dir || 'ltr';
      caption.textContent = button.dataset.enlarge;
      viewport.replaceChildren(full);
      setZoom(false);
      viewer.showModal();
    });
  }
  zoom.addEventListener('click', () => setZoom(!viewer.classList.contains('ax-natural')));
  viewer.addEventListener('click', event => {
    if (event.target === viewer) viewer.close();
  });
  viewer.addEventListener('close', () => viewport.replaceChildren());
})();

// The command names come from the CLI. This reference never executes them.
(() => {
  const commands = document.querySelectorAll('#yy [data-command]');
  const description = document.querySelector('#yy output');
  for (const command of commands) {
    command.addEventListener('click', () => {
      for (const item of commands) item.setAttribute('aria-pressed', String(item === command));
      description.textContent = command.dataset.command;
    });
  }
})();

// Keep each screenshot, its explanation and its full-size view together.
for (const group of document.querySelectorAll('.ax-selector')) {
  const designs = group.querySelectorAll('button');
  for (const design of designs) {
    design.addEventListener('click', () => {
      for (const item of designs) {
        const selected = item === design;
        item.setAttribute('aria-pressed', String(selected));
        document.getElementById(item.getAttribute('aria-controls')).hidden = !selected;
      }
    });
  }
}

// Live activity for public sources only. Never fetch private repos or send credentials.
(() => {
  const sources = {
    love: { repo: 'turbo-lovers', ref: 'main' },
    hochwald: { repo: 'portfolio2611', ref: 'codex/hochwald-presentation', path: 'hochwald' },
  };
  const maxAge = 30 * 60 * 1000;
  const formatter = new Intl.DateTimeFormat('de-DE', { day: '2-digit', month: 'short', year: 'numeric', timeZone: 'Europe/Berlin' });
  function render(row, item, source) {
    if (!item || !/^[0-9a-f]{40}$/i.test(item.sha) || typeof item.commit?.message !== 'string') return false;
    const when = new Date(item.commit.committer?.date);
    if (!Number.isFinite(when.getTime())) return false;
    const subject = item.commit.message.split(/\r?\n/, 1)[0].trim();
    if (!subject) return false;
    const link = row.querySelector('a');
    link.href = 'https://github.com/kokekochan/' + source.repo + '/commit/' + item.sha;
    link.textContent = item.sha.slice(0, 7) + ' · ' + (subject.length > 100 ? subject.slice(0, 97) + '…' : subject);
    const date = row.querySelector('time') || row.appendChild(document.createElement('time'));
    date.dateTime = when.toISOString();
    date.textContent = formatter.format(when);
    return true;
  }
  async function load(row) {
    const source = sources[row.dataset.commitFeed];
    if (!source) return;
    const key = 'ax-public-commit-v1:' + row.dataset.commitFeed;
    try {
      const cached = JSON.parse(sessionStorage.getItem(key) || 'null');
      if (cached && Date.now() - cached.checked < maxAge && render(row, cached.item, source)) return;
    } catch { /* No storage is required. */ }
    const query = new URLSearchParams({ sha: source.ref, per_page: '1' });
    if (source.path) query.set('path', source.path);
    try {
      const response = await fetch('https://api.github.com/repos/kokekochan/' + source.repo + '/commits?' + query, {
        credentials: 'omit', headers: { Accept: 'application/vnd.github+json' },
      });
      if (!response.ok) return;
      const [item] = await response.json();
      if (render(row, item, source)) {
        try { sessionStorage.setItem(key, JSON.stringify({ checked: Date.now(), item })); } catch {}
      }
    } catch { /* The normal GitHub history link stays visible offline or if rate limited. */ }
  }
  const rows = document.querySelectorAll('[data-commit-feed]');
  if (!('IntersectionObserver' in window)) { rows.forEach(load); return; }
  const observer = new IntersectionObserver(entries => {
    for (const entry of entries) if (entry.isIntersecting) {
      observer.unobserve(entry.target);
      load(entry.target);
    }
  }, { rootMargin: '250px 0px' });
  rows.forEach(row => observer.observe(row));
})();
