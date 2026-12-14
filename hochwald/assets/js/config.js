// Release knobs. Colors and light ramps come from tools/directions/themes.json.
// Per-product values, cameras and art belong in heatpump/profiles. Per-installer
// choices belong in heatpump/projects. Prices and their sources live in calculator.js.
export const config = {
  editions: {
    A: { path: '', name: 'Wärmebild', headline: 'Wärme sichtbar machen', lead: 'Entdecken Sie, wie aus Luft Heizwärme wird.', description:'Folgen Sie der Wärme mit der Lupe. Öffnen Sie das Gerät und verfolgen Sie den Kältekreis.' },
    B: { path: 'pruefstand/', name: 'Prüfstand', headline: 'Wärme im Detail', lead: 'Sehen Sie, wie die einzelnen Teile zusammenarbeiten.', description:'Wechseln Sie die Ansicht, prüfen Sie Maße und bewegen Sie den Rollkolben im Schnitt.' },
    C: { path: 'atelier/', name: 'Atelier', headline: 'Wärme aus Luft', lead: 'Hier sehen Sie, was in ihnen steckt.', description:'Führen Sie das Licht über die Oberfläche. Entdecken Sie das Gerät in Nahaufnahmen.' },
  },
  motion: { stepMs: 1080, release: .38, extractionMm: 65, turns: 1.35,
    stationMs: 4600, fadeMs: 155, sweepMs: 3800, pinTransition: .22 },
  model: { air: 7, flow: 35, budgetYears: 20, minArea: 60, maxArea: 350,
    initialSite: 0, initialHouse: 1, nightGeneral: 40, nightPure: 35 },
  gpu: { phone: 820, longPhoneSide: 980, ratio: [1,1.5,2], samples: [0,6,12],
    maxPixels: [0,680000,1750000], exposure: 1.15, ambient: .084, shadowRadius: .045 },
  limits: { critical: 600000, coreGzip: 60000, mobile3d: 2500000, desktop3d: 5000000,
    mobileTextures: 1024, desktopTextures: 2048, mobileTris: 120000, desktopTris: 350000,
    mobileDraws: 60, desktopDraws: 120, cls: .02, lcpMs: 2000, inpMs: 200,
    performance: {mobile: 90, desktop: 95}, accessibility: 100, seo: 100, practices: 100 }
};
