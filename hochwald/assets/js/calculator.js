import { renderCharts } from './charts.js';

// Every value carries its provenance. Values marked model=true are illustrative
// inputs, not measured market statistics. Sourced values are checked before release.
export const assumptions = {
  demand: {
    alt: { value: 180, unit: 'kWh/m²a', model: true, note: 'Modellwert innerhalb des gewählten Bedarfsbands' },
    partial: { value: 120, unit: 'kWh/m²a', model: true, note: 'Modellwert innerhalb des gewählten Bedarfsbands' },
    new: { value: 50, unit: 'kWh/m²a', model: true, note: 'Modellwert innerhalb des gewählten Bedarfsbands' },
  },
  efficiency: {
    gas: { value: .85, unit: 'Nutzungsgrad', model: true },
    oil: { value: .82, unit: 'Nutzungsgrad', model: true },
  },
  prices: {
    gas: { value: .115, unit: 'EUR/kWh', model: true },
    oil: { value: 1.02, unit: 'EUR/l', model: true },
    heatPump: { value: .275, unit: 'EUR/kWh', model: true },
    oilEnergy: { value: 10, unit: 'kWh/l', model: true },
  },
  co2: {
    gas: { value: .201, unit: 'kg/kWh', model: true },
    oil: { value: .266, unit: 'kg/kWh', model: true },
    grid: { value: .38, unit: 'kg/kWh', model: true },
  },
  scop: { value: 5.0, unit: 'SCOP W35', model: true, note: 'Beispielwert des fiktiven Modells HW-09' },
  investment: { value: 25000, unit: 'EUR', model: true, note: 'Beispielhafte System- und Installationskosten' },
  maintenance: {
    old: { value: 300, unit: 'EUR/a', model: true },
    heatPump: { value: 200, unit: 'EUR/a', model: true },
  },
  escalation: {
    energy: { value: .02, unit: 'p. a.', model: true, note: 'Keine Prognose' },
    co2Price: { value: 55, unit: 'EUR/t', model: true, note: 'Modellstartwert' },
    co2Step: { value: 5, unit: 'EUR/t pro Jahr', model: true, note: 'Lineare Modellannahme' },
  },
};

const currency = new Intl.NumberFormat('de-DE', { style: 'currency', currency: 'EUR', maximumFractionDigits: 0 });
const integer = new Intl.NumberFormat('de-DE', { maximumFractionDigits: 0 });

export function calculate({ area, fuel, insulation }, data = assumptions) {
  const heatDemand = area * data.demand[insulation].value;
  const fuelEnergy = heatDemand / data.efficiency[fuel].value;
  const hpEnergy = heatDemand / data.scop.value;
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
    const co2Price = data.escalation.co2Price.value + data.escalation.co2Step.value * i;
    // Direct CO₂ prices are applied to fossil fuels. Generation costs for grid
    // electricity are already represented in the heat-pump tariff.
    const oldYear = costOld * energyFactor + co2Old * co2Price / 1000 + data.maintenance.old.value;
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
    ['Jahresarbeitszahl HW-09', data.scop, 'SCOP'],
    ['Investition', data.investment, 'EUR'],
    ['Wartung heute', data.maintenance.old, 'EUR/Jahr'],
    ['Wartung Wärmepumpe', data.maintenance.heatPump, 'EUR/Jahr'],
    ['Energiepreisänderung', data.escalation.energy, '% pro Jahr'],
    ['CO₂-Preis Start / Schritt', data.escalation.co2Price, 'EUR/t'],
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
  const co2Row = body.lastElementChild;
  if (co2Row) co2Row.querySelector('td').textContent += ` / +${data.escalation.co2Step.value} EUR/t jährlich`;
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

  function update() {
    queued = false;
    const area = Number(areaInput.value);
    const fuel = form.elements.fuel.value;
    const insulation = insulationInput.value;
    const result = calculate({ area, fuel, insulation });
    areaOutput.value = `${area} m²`;
    areaOutput.textContent = `${area} m²`;
    yearOutput.textContent = `${result.yearlySaving < 0 ? '−' : ''}${currency.format(Math.abs(result.yearlySaving))}`;
    noteOutput.textContent = `${integer.format(result.heatDemand)} kWh Wärmebedarf · ${integer.format(result.hpEnergy)} kWh Strom im Modelljahr`;
    breakEvenOutput.textContent = result.breakEvenYear === null
      ? 'Kein Schnittpunkt in 20 Jahren'
      : `Schnittpunkt: Jahr ${result.breakEvenYear}`;
    renderCharts(result, { animate: first });
    first = false;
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
  const initial = update();
  window.__hochwaldCalculator = { assumptions, calculate, update };
  return { update, result: initial };
}
