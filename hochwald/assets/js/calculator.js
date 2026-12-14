// Every value carries its provenance. Values marked model=true are illustrative
// inputs, not measured market statistics. Sourced values are checked before release.
export const sources = {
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
    date: 'Abruf am 14.12.2026',
  },
  efficiency: {
    label: 'Finanztip, alte Öl- und Gasheizungen',
    url: 'https://www.finanztip.de/presse/zoegern-beim-heizungstausch-kann-tausende-euro-kosten/',
    date: '25.02.2026',
  },
  gasCO2: {
    label: 'UBA, Emissionsfaktoren v2.1',
    url: 'https://www.umweltbundesamt.de/themen/wirtschaft-konsum/wirtschaft-umwelt/umwelt-energiemanagement/emissionsfaktoren-zur-treibhausgasbilanzierung-von',
    date: '28.02.2026',
  },
  oilCO2: {
    label: 'UBA, Emissionsfaktoren v2.1',
    url: 'https://www.umweltbundesamt.de/themen/wirtschaft-konsum/wirtschaft-umwelt/umwelt-energiemanagement/emissionsfaktoren-zur-treibhausgasbilanzierung-von',
    date: '28.02.2026',
  },
  gridCO2: {
    label: 'UBA, Strommix 2025 (Schätzung)',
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
    alt: { value: 200, unit: 'kWh/m²a', model: true, source: sources.demand, note: 'Modell für einen unsanierten Altbau. Gebäudetypen nach IWU.' },
    partial: { value: 80, unit: 'kWh/m²a', model: true, source: sources.demand, note: 'Modell für ein teilsaniertes Haus. Der Begriff ist nicht normiert.' },
    new: { value: 55, unit: 'kWh/m²a', model: true, source: sources.demand, note: 'Modell für einen Neubau. Keine Anforderung an die Planung.' },
  },
  efficiency: {
    gas: { value: .70, unit: 'Nutzungsgrad', model: true, source: sources.efficiency, note: 'Modell für einen alten Kessel. Spanne 0,70 bis 0,80.' },
    oil: { value: .70, unit: 'Nutzungsgrad', model: true, source: sources.efficiency, note: 'Modell für einen alten Kessel. Spanne 0,70 bis 0,80.' },
  },
  prices: {
    gas: { value: .1223, unit: 'EUR/kWh', source: sources.gasPrice, note: 'Neukundentarife, EFH mit 20.000 kWh/Jahr' },
    oil: { value: .94, unit: 'EUR/l', source: sources.oilPrice, note: '0,094 €/kWh × 10 kWh/l. Umrechnung im Modell, kein Tagespreis.' },
    heatPump: { value: .262, unit: 'EUR/kWh', source: sources.hpPrice, note: 'Mittel im Abrechnungsjahr 2025. Ein Sondertarif ist nicht überall verfügbar.' },
    oilEnergy: { value: 10, unit: 'kWh/l', model: true, source: sources.oilEnergy, note: 'Gerundete Modellannahme. Die Quelle erläutert den Verbrauch in Litern.' },
  },
  co2: {
    gas: { value: .183, unit: 'kg/kWh', source: sources.gasCO2, note: 'Direktes CO₂, Brennwert wie auf der Gasrechnung. UBA, Blatt 01, Zeile 41.' },
    oil: { value: .266, unit: 'kg/kWh', source: sources.oilCO2, note: 'Direktes CO₂ pro kWh Heizwert, UBA, Blatt 01, Zeile 33.' },
    grid: { value: .344, unit: 'kg/kWh', source: sources.gridCO2, note: 'Direktes CO₂, deutscher Strommix 2025. UBA, S. 23, geschätzt.' },
  },
  jaz: { value: 3.0, unit: 'JAZ', model: true, source: sources.jaz, note: 'Annahme für das ganze Jahr. Vom COP im Kältekreis unabhängig.' },
  investment: { value: 25000, unit: 'EUR', model: true, note: 'Modell für Gerät und Einbau, kein Angebot.' },
  maintenance: {
    old: { value: 300, unit: 'EUR/a', model: true, note: 'Modellannahme' },
    heatPump: { value: 200, unit: 'EUR/a', model: true, note: 'Modellannahme' },
  },
  escalation: {
    energy: { value: .02, unit: 'p. a.', model: true, note: 'Nominale Modellannahme für alle Energieträger. CO₂-Kosten sind im Preis enthalten.' },
  },
};

export function calculate({ area, fuel, insulation }, data = assumptions) {
  if (!Number.isFinite(area) || area <= 0 || !['gas', 'oil'].includes(fuel)
    || !Object.hasOwn(data.demand, insulation) || !(data.jaz.value > 0)) throw new RangeError('Ungültiges Hausmodell');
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
