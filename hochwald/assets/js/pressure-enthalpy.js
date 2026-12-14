/** Build-time R290 properties, bar absolute and kJ/kg. No equation of state in the browser. */
export const stations = ['Verdampfen', 'Verdichten', 'Verflüssigen', 'Entspannen'];

export function cycleAt(table, air, flow) {
  const t = table.temperatures.indexOf(air);
  const w = table.flows.indexOf(flow);
  if (t < 0 || w < 0) throw new RangeError('Außerhalb des Modellbereichs');
  const row = table.cycles[w * table.temperatures.length + t];
  if (row.air !== air || row.flow !== flow) throw new Error('Zustandstabelle falsch sortiert');
  return row;
}

// A station runs from the preceding outlet to the numbered outlet. At 1, all
// displayed values are the exact stored state. Intermediate samples describe
// process progress, not the residence time of a particular molecule.
export function processPath(row, station) {
  if (!Number.isInteger(station) || station < 1 || station > 4) throw new RangeError('Station');
  const start = row.states[(station + 2) % 4];
  const end = row.states[station - 1];
  return [start, ...row.traces[station - 1].map(([p, T, h, x]) => ({ p, T, h, x })), end];
}

function phaseFrom(x, station, a, b) {
  if (x != null) return x <= 0 ? 'flüssig' : x >= 1 ? 'Gas' : 'Nassdampf';
  if (station === 4 || (station === 3 && a.x === 0)) return 'flüssig';
  return a.phase === b.phase && a.phase ? a.phase : 'Gas';
}

function sample(path, station, progress) {
  if (!Number.isFinite(progress)) throw new RangeError('Fortschritt');
  const start = path[0], end = path.at(-1);
  if (progress <= 0) return start;
  if (progress >= 1) return end;
  const coordinate = station % 2 ? s => s.h : s => Math.log(s.p);
  const delta = coordinate(end) - coordinate(start);
  const fraction = s => (coordinate(s) - coordinate(start)) / delta;
  const i = path.findIndex(s => fraction(s) >= progress);
  const a = path[i - 1], b = path[i];
  const k = (progress - fraction(a)) / (fraction(b) - fraction(a));
  const mix = key => a[key] + (b[key] - a[key]) * k;
  const p = a.p === b.p ? a.p : a.p * (b.p / a.p) ** k;
  const x = a.x != null && b.x != null ? mix('x') : null;
  return { p, T: mix('T'), h: mix('h'), x, phase: phaseFrom(x, station, a, b) };
}

export function sampleProcess(row, station, progress) {
  return sample(processPath(row, station), station, progress);
}

const ns = 'http://www.w3.org/2000/svg';
const ink = 'var(--ph-ink, currentColor)';
const accent = 'var(--ph-accent, currentColor)';
const paper = 'var(--ph-paper, white)';
let serial = 0;
const X = h => 52 + (h - 90) * 525 / 690;
const Y = p => 294 - Math.log(p / 1.4) * 252 / Math.log(50 / 1.4);
const point = (h,p) => X(h).toFixed(2) + ',' + Y(p).toFixed(2);
const poly = samples => 'M' + samples.map(([h,p]) => point(h,p)).join('L');
const decimal = (n, precision) => n.toFixed(precision).replace('.', ',').replace('-', '−');

function append(root, tag, attributes = {}, value = '') {
  const node = document.createElementNS(ns, tag);
  for (const [k,v] of Object.entries(attributes)) node.setAttribute(k, v);
  if (value) node.textContent = value;
  root.appendChild(node);
  return node;
}

/** One reusable SVG. Cursor updates mutate two elements, leaving axes and type stable. */
export function drawPH(svg, table) {
  const id = 'ph-' + ++serial;
  svg.replaceChildren();
  svg.setAttribute('viewBox','0 0 600 355');
  svg.setAttribute('role','img');
  svg.setAttribute('aria-labelledby',id+'-title '+id+'-desc');
  append(svg,'title',{id:id+'-title'},'R290 · Druck und Enthalpie');
  const desc = append(svg,'desc',{id:id+'-desc'});
  svg.style.containerType = 'inline-size';
  svg.style.aspectRatio = '600 / 355';
  const defs = append(svg,'defs');
  // Keep the labels legible when the plot is narrower than its viewBox.
  append(defs,'style',{},`
    @container (max-width: 470px) {
      .ph-axis text { font-size: 21px }
      .ph-axis .ph-skip { display: none }
    }
  `);
  const clip = append(defs,'clipPath',{id});
  append(clip,'rect',{x:52,y:42,width:525,height:252});
  const plot = append(svg,'g',{class:'ph-axis',fill:ink,'font-size':14,'font-variant-numeric':'tabular-nums'});
  const data = append(plot,'g',{'clip-path':'url(#'+id+')',fill:'none',stroke:ink});
  const grid = append(data,'g',{'stroke-width':0.8,opacity:.2});
  const ph = table.chart;
  for (const h of [100,200,300,400,500,600,700]) {
    const x = X(h);
    append(grid,'path',{d:'M'+x+' 42V294'});
    append(plot,'text',{x,y:319,'text-anchor':'middle',class:h%200===0?'ph-tick ph-skip':'ph-tick'},String(h));
  }
  for (const p of [2,3,5,10,20,30,40]) {
    const y = Y(p);
    append(grid,'path',{d:'M52 '+y+'H577'});
    append(plot,'text',{x:39,y:y+5,'text-anchor':'end',class:p===30?'ph-skip ph-30':p===3?'ph-3':''},String(p));
  }
  append(plot,'text',{x:52,y:23,'font-size':15},'Druck (bar absolut) · log');
  append(plot,'text',{x:577,y:345,class:'ph-unit','text-anchor':'end','font-size':15},'Enthalpie (kJ/kg)');
  append(plot,'path',{d:'M52 42V294H577',fill:'none',stroke:ink,'stroke-width':1.2});
  const outline = ph.dome.map(([p,,hf]) => [hf,p])
    .concat(ph.dome.slice(0,-1).reverse().map(([p,,,hg]) => [hg,p]));
  append(data,'path',{d:poly(outline)+'Z',fill:ink,'fill-opacity':.045,'stroke-width':1.55,opacity:.78});
  const iso = append(data,'g',{opacity:.33,'stroke-width':.85,'stroke-dasharray':'4 3'});
  for (const curve of ph.isotherms) {
    const line = append(iso,'path',{d:poly(curve.points)});
    append(line,'title',{},decimal(curve.T,0)+' °C');
  }
  append(data,'circle',{cx:X(ph.critical.h),cy:Y(ph.critical.p),r:3,fill:ink});
  append(plot,'path',{d:'M330 18h28',class:'ph-key',stroke:ink,'stroke-dasharray':'4 3',opacity:.67});
  append(plot,'text',{x:369,y:23,'font-size':14},'Isothermen · 20 K');
  const trace = append(data,'path',{stroke:accent,'stroke-width':2.8,'stroke-linejoin':'round'});
  const active = append(data,'path',{stroke:accent,'stroke-width':5,'stroke-linecap':'round'});
  const markers = Array.from({length:4},(_,i) => {
    const g = append(plot,'g',{'text-anchor':'middle','font-size':16,'font-weight':600});
    append(g,'circle',{r:5,stroke:accent,fill:paper,'stroke-width':2.5});
    const label = append(g,'text',{x:i<2 ? 14 : -14,y:i===0 || i===3 ? 22 : -11,
      'paint-order':'stroke',stroke:paper,'stroke-width':4,'stroke-linejoin':'round'},String(i+1));
    return {g,label};
  });
  const dot = append(plot,'g',{'data-cursor':''});
  append(dot,'circle',{r:10,fill:accent,stroke:paper,'stroke-width':2});
  append(dot,'circle',{r:3.3,fill:paper});
  const d = path => poly(path.map(s => [s.h,s.p]));
  let current, paths, prev;
  return function update(row, station=2, progress=1) {
    if (!Number.isInteger(station) || station < 1 || station > 4) throw new RangeError('Station');
    if (row !== current) {
      current = row;
      paths = stations.map((_,i) => processPath(row,i+1));
      trace.setAttribute('d',d(paths.flatMap(path=>path.slice(0,-1)))+'Z');
      row.states.forEach((s,i)=>markers[i].g.setAttribute('transform','translate('+point(s.h,s.p)+')'));
      prev = undefined;
    }
    if (prev !== station) {
      active.setAttribute('d',d(paths[station-1]));
      markers.forEach(({label},i)=>label.setAttribute('fill',station===i+1 ? accent : ink));
      desc.textContent = 'Modell, keine Messung. Außenluft '+decimal(row.air,0)+' °C, Vorlauf '+
        row.flow+' °C. '+row.states.map((s,i)=>(i+1)+' · '+stations[i]+' bei '+
        decimal(s.p,2)+' bar und '+decimal(s.h,1)+' kJ/kg.').join(' ')+' Gewählt ist '+stations[station-1]+'.';
      prev = station;
    }
    const s = sample(paths[station-1],station,progress);
    dot.setAttribute('transform','translate('+point(s.h,s.p)+')');
    return s;
  };
}
