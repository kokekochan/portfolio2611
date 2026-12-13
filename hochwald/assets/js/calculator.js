import { renderCharts } from './charts.js';

// Every value carries its provenance. Values marked model=true are illustrative
// inputs, not measured market statistics. Sourced values are checked before release.
const sources = {
  gasPrice: {
    label: 'BDEW Gaspreisanalyse, EFH-Neukundentarif',
    url: 'https://www.bdew.de/service/daten-und-grafiken/bdew-gaspreisanalyse/',
    date: '28.10.2026',
  },
  oilPrice: {
    label: 'Heizspiegel 2026 / co2online, Abrechnungsjahr 2025',
    url: 'https://www.co2online.de/energie-sparen/heizenergie-sparen/heizkosten-sparen/heizkosten-pro-m2-vergleich/',
    date: '22.09.2026',
  },
  oilEnergy: {
    label: 'co2online, Heizölverbrauch',
    url: 'https://www.co2online.de/modernisieren-und-bauen/heizung/verbrauch-einer-oelheizung/',
    date: '23.10.2024',
  },
  hpPrice: {
    label: 'Heizspiegel 2026 / co2online, Wärmepumpenstrom',
    url: 'https://www.co2online.de/energie-sparen/heizenergie-sparen/heizkosten-sparen/heizkosten-pro-m2-vergleich/',
    date: '22.09.2026',
  },
  demand: {
    label: 'IWU Deutsche Wohngebäudetypologie',
    url: 'https://www.iwu.de/publikationen/fachinformationen/gebaeudetypologie',
    date: '10.02.2015',
  },
  efficiency: {
    label: 'Finanztip, alte Öl- und Gasheizungen',
    url: 'https://www.finanztip.de/presse/zoegern-beim-heizungstausch-kann-tausende-euro-kosten/',
    date: '25.02.2026',
  },
  gasCO2: {
    label: 'UBA, Emissionsfaktoren v2.1',
    url: 'https://www.umweltbundesamt.de/themen/wirtschaft-konsum/wirtschaft-umwelt/umwelt-energiemanagement/emissionsfaktoren-zur-treibhausgasbilanzierung-von',
    date: '20.03.2026',
  },
  oilCO2: {
    label: 'UBA, Emissionsfaktoren v2.1',
    url: 'https://www.umweltbundesamt.de/themen/wirtschaft-konsum/wirtschaft-umwelt/umwelt-energiemanagement/emissionsfaktoren-zur-treibhausgasbilanzierung-von',
    date: '20.03.2026',
  },
  gridCO2: {
    label: 'UBA, Strommix 2025 (vorläufig)',
    url: 'https://www.umweltbundesamt.de/publikationen/entwicklung-der-spezifischen-treibhausgas-0',
    date: 'März 2026',
  },
  jaz: {
    label: 'Verbraucherzentrale, Wärmepumpen-Ratgeber',
    url: 'https://www.verbraucherzentrale.de/wissen/energie/heizen-und-warmwasser/waermepumpe-alles-was-sie-wissen-muessen-5439',
    date: '14.04.2026',
  },
};

export const assumptions = {
  demand: {
    alt: { value: 200, unit: 'kWh/m²a', model: true, source: sources.demand, note: 'Modellwert aus der IWU-Spanne 97,7–262,2; kein gewichteter Durchschnitt' },
    partial: { value: 80, unit: 'kWh/m²a', model: true, source: sources.demand, note: 'Proxy: konventionell sanierte Beispielgebäude; „teilsaniert“ ist nicht normiert' },
    new: { value: 55, unit: 'kWh/m²a', model: true, source: sources.demand, note: 'Modellwert aus der IWU-Spanne für Neubau ab 2016' },
  },
  efficiency: {
    gas: { value: .70, unit: 'Nutzungsgrad', source: sources.efficiency, note: 'Konservativer Modellwert aus der Spanne 0,70–0,80' },
    oil: { value: .70, unit: 'Nutzungsgrad', source: sources.efficiency, note: 'Konservativer Modellwert aus der Spanne 0,70–0,80' },
  },
  prices: {
    gas: { value: .1223, unit: 'EUR/kWh', source: sources.gasPrice, note: 'Neukundentarife, EFH mit 20.000 kWh/Jahr' },
    oil: { value: .94, unit: 'EUR/l', source: sources.oilPrice, note: '0,094 €/kWh × 10 kWh/l = 0,94 €/l; Abrechnungsmittel, kein Tagespreis' },
    heatPump: { value: .262, unit: 'EUR/kWh', source: sources.hpPrice, note: 'Abrechnungsmittel 2025; Verfügbarkeit eines Sondertarifs ist nicht garantiert' },
    oilEnergy: { value: 10, unit: 'kWh/l', source: sources.oilEnergy, note: 'Gerundete Umrechnung' },
  },
  co2: {
    gas: { value: .202, unit: 'kg/kWh', source: sources.gasCO2, note: 'Direkte CO₂-Emissionen, Heizwertbasis; gerundet' },
    oil: { value: .266, unit: 'kg/kWh', source: sources.oilCO2, note: 'Direkte CO₂-Emissionen; gerundet' },
    grid: { value: .344, unit: 'kg/kWh', source: sources.gridCO2, note: 'Direkte CO₂-Emissionen des deutschen Strommix 2025' },
  },
  jaz: { value: 3.0, unit: 'JAZ', model: true, source: sources.jaz, note: 'Konservative Modellannahme; bewusst unabhängig von den fiktiven SCOP-Werten im Datenblatt' },
  investment: { value: 25000, unit: 'EUR', model: true, note: 'Beispielhafte System- und Installationskosten, kein Angebot' },
  maintenance: {
    old: { value: 300, unit: 'EUR/a', model: true, note: 'Modellannahme' },
    heatPump: { value: 200, unit: 'EUR/a', model: true, note: 'Modellannahme' },
  },
  escalation: {
    energy: { value: .02, unit: 'p. a.', model: true, note: 'Nominale Modellannahme, keine Prognose; enthält pauschal künftige Preis- und CO₂-Effekte' },
  },
};

const currency = new Intl.NumberFormat('de-DE', { style: 'currency', currency: 'EUR', maximumFractionDigits: 0 });
const integer = new Intl.NumberFormat('de-DE', { maximumFractionDigits: 0 });

export function calculate({ area, fuel, insulation }, data = assumptions) {
  const heatDemand = area * data.demand[insulation].value;
  const fuelEnergy = heatDemand / data.efficiency[fuel].value;
  const hpEnergy = heatDemand / data.jaz.value;
  const fuelPrice = fuel === 'oil'
    ? data.prices.oil.value / data.prices.oilEnergy.value
    : data.prices.gas.value;
  const costOld = fuelEnergy * fuelPrice;
  const costHP = hpEnergy * data.prices.heatPump.value;
  const co2Old = fuelEnergy * data.co2[fuel].value;
  const co2HP = hpEnergy * data.co2.grid.value;

  const oldSeries = [0];
  const hpSeries = [data.investment.value];
  let breakEvenYear = null;
  for (let year = 1; year <= 20; year++) {
    const i = year - 1;
    const energyFactor = (1 + data.escalation.energy.value) ** i;
    // End-customer energy prices already include applicable taxes and CO₂
    // price components. Do not add a separate CO₂ charge to the curve.
    const oldYear = costOld * energyFactor + data.maintenance.old.value;
    const hpYear = costHP * energyFactor + data.maintenance.heatPump.value;
    oldSeries.push(oldSeries[year - 1] + oldYear);
    hpSeries.push(hpSeries[year - 1] + hpYear);
    if (breakEvenYear === null && hpSeries[year] <= oldSeries[year]) breakEvenYear = year;
  }

  return {
    area, fuel, insulation, heatDemand, fuelEnergy, hpEnergy,
    costOld, costHP, yearlySaving: costOld - costHP,
    co2Old, co2HP, oldSeries, hpSeries, breakEvenYear,
  };
}

function sourceCell(item) {
  const td = document.createElement('td');
  if (item.source?.url) {
    const link = document.createElement('a');
    link.href = item.source.url;
    link.textContent = item.source.label;
    link.rel = 'noopener';
    td.append(link);
    if (item.source.date) td.append(document.createTextNode(` · ${item.source.date}`));
  } else {
    td.textContent = item.model ? 'Modellannahme, keine Statistik' : 'Geprüfte Quelle';
  }
  if (item.note) td.append(document.createElement('br'), document.createTextNode(item.note));
  return td;
}

function renderAssumptions(data) {
  const body = document.getElementById('assumptions');
  if (!body) return;
  body.replaceChildren();
  const rows = [
    ['Wärmebedarf Altbau', data.demand.alt, 'kWh/m²a'],
    ['Wärmebedarf teilsaniert', data.demand.partial, 'kWh/m²a'],
    ['Wärmebedarf Neubau', data.demand.new, 'kWh/m²a'],
    ['Nutzungsgrad Gas', data.efficiency.gas, 'Faktor'],
    ['Nutzungsgrad Öl', data.efficiency.oil, 'Faktor'],
    ['Gaspreis', data.prices.gas, 'EUR/kWh'],
    ['Heizölpreis', data.prices.oil, 'EUR/l'],
    ['Energieinhalt Heizöl', data.prices.oilEnergy, 'kWh/l'],
    ['Wärmepumpentarif', data.prices.heatPump, 'EUR/kWh'],
    ['Emissionsfaktor Gas', data.co2.gas, 'kg/kWh'],
    ['Emissionsfaktor Heizöl', data.co2.oil, 'kg/kWh'],
    ['Emissionsfaktor Strommix', data.co2.grid, 'kg/kWh'],
    ['Jahresarbeitszahl', data.jaz, 'JAZ'],
    ['Investition', data.investment, 'EUR'],
    ['Wartung heute', data.maintenance.old, 'EUR/Jahr'],
    ['Wartung Wärmepumpe', data.maintenance.heatPump, 'EUR/Jahr'],
    ['Energiepreisänderung', data.escalation.energy, '% pro Jahr'],
  ];
  for (const [label, item, unit] of rows) {
    const tr = document.createElement('tr');
    const th = document.createElement('th');
    th.scope = 'row';
    th.textContent = label;
    const value = document.createElement('td');
    let display = item.value;
    if (unit === '% pro Jahr') display = `${item.value * 100} %`;
    else if (unit === 'Faktor') display = item.value.toLocaleString('de-DE');
    else if (unit.startsWith('EUR')) display = `${item.value.toLocaleString('de-DE')} ${unit}`;
    else display = `${item.value.toLocaleString('de-DE')} ${item.unit}`;
    value.textContent = display;
    tr.append(th, value, sourceCell(item));
    body.append(tr);
  }
}

export function initCalculator() {
  const form = document.getElementById('calc-form');
  if (!form) return null;
  const areaInput = document.getElementById('area');
  const areaOutput = document.getElementById('area-output');
  const insulationInput = document.getElementById('insulation');
  const yearOutput = document.getElementById('savings-year');
  const noteOutput = document.getElementById('savings-note');
  const breakEvenOutput = document.getElementById('break-even');
  let queued = false;
  let first = true;
  let animation;
  const api = { update, calculate, assumptions, result: null };

  function update() {
    queued = false;
    const area = Number(areaInput.value);
    const fuel = form.elements.fuel.value;
    const insulation = insulationInput.value;
    const result = calculate({ area, fuel, insulation });
    areaOutput.value = `${area} m²`;
    areaOutput.textContent = `${area} m²`;
    const difference = result.yearlySaving;
    const previous = api.result?.yearlySaving ?? difference;
    const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
    cancelAnimationFrame(animation);
    const start = performance.now();
    function count(now) {
      const t = reduced || previous === difference ? 1 : Math.min(1, Math.max(0, now-start)/320);
      const value = difference + (previous - difference) * (1-t)**3;
      yearOutput.textContent = currency.format(Math.abs(value));
      if (t < 1) animation = requestAnimationFrame(count);
    }
    count(start);
    document.getElementById('result-label').textContent = difference < 0 ? 'Mögliche Mehrkosten pro Jahr' : 'Mögliche Ersparnis pro Jahr';
    document.getElementById('monthly').textContent = 'Im Schnitt '+currency.format(Math.abs(difference)/12)+' pro Monat';
    document.getElementById('current-fuel').textContent = fuel === 'gas' ? 'Gas' : 'Heizöl';
    document.getElementById('cost-before').textContent = currency.format(result.costOld);
    document.getElementById('cost-after').textContent = currency.format(result.costHP);
    document.querySelectorAll('.meter span').forEach((bar,i) => {
      bar.style.width = 100 * (i ? result.costHP : result.costOld) / Math.max(result.costOld,result.costHP)+'%';
    });
    document.getElementById('co2-comparison').textContent = 'CO₂ im Modelljahr mit Wärmepumpe: '+integer.format(result.co2HP)+' kg statt '+integer.format(result.co2Old)+' kg.';
    noteOutput.textContent = `${integer.format(result.heatDemand)} kWh Wärmebedarf · ${integer.format(result.hpEnergy)} kWh Strom im Modelljahr`;
    breakEvenOutput.textContent = result.breakEvenYear === null
      ? 'Kein Schnittpunkt in 20 Jahren'
      : `Schnittpunkt: Jahr ${result.breakEvenYear}`;
    renderCharts(result, { animate: first });
    first = false;
    api.result = result;
    return result;
  }

  function queueUpdate() {
    if (queued) return;
    queued = true;
    requestAnimationFrame(update);
  }
  form.addEventListener('input', queueUpdate);
  form.addEventListener('change', queueUpdate);
  form.addEventListener('submit', (event) => event.preventDefault());
  renderAssumptions(assumptions);
  update();
  window.__hochwaldCalculator = api;
  return api;
}
