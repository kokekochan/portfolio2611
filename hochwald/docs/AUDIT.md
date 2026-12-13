# The starting point · 13 December 2026 UTC

Tested `d8c55b5` from the presentation branch. The local build passed the asset, JS syntax, anchor and calculator checks. No change to production code in this audit.

## Browser evidence

Chromium 156.0.8078.79 on Linux, headless SwiftShader, no hardware GPU. Local Python HTTP server, **no HTTP compression**, cold navigation. Lighthouse 13.8.0, default simulated mobile and desktop preset. One run per preset. Performance scores measure this machine and are not field results.

| Lighthouse | Mobile | Desktop |
| --- | ---: | ---: |
| Performance | 67 | 65 |
| Accessibility | 96 | 100 |
| Best practices / SEO | 100 / 100 | 100 / 100 |
| LCP | 1.3 s | 0.3 s |
| CLS | <0.001 | <0.001 |
| Total blocking time | 14.32 s | 4.75 s |
| Navigation payload | 2,473 KiB | 2,473 KiB |

The brief's 800 KiB and ~8.1 MB full-scroll transfer are not directly comparable because transport encoding matters. Here both scroll runs transferred 9,797,011 bytes from browser resource timing, including a 6,802,165-byte film body. Do not count local blob playback as a second transfer. The earlier 161 s mobile blocking figure did not recur. Long tasks and continuous visible-hero work did.

- Playwright at 390 × 844 and 1440 × 900 CSS px. Captured at 0.9 viewport intervals plus the bottom. 14 and 13 images respectively, no horizontal overflow in those samples, no console or page errors. Longest observed long task 1,694 ms and 2,665 ms. No physical phone.
- [Mobile log](qa/scroll-390.json) · [desktop log](qa/scroll-1440.json) · [mobile Lighthouse](qa/baseline-mobile.json.gz) · [desktop Lighthouse](qa/baseline-desktop.json.gz). Archived JSON omits screenshot payloads. Original JSON, full scroll screenshots, contact sheets and capture script remain in the private `_work/qa/` folder.
- To reproduce at that revision, run `npm run build` then `python3 -m http.server 3000 --bind 127.0.0.1 --directory dist`. Use Lighthouse with Chromium and flags `--headless --enable-unsafe-swiftshader --use-angle=swiftshader`. Add `--preset=desktop` for the desktop pass.

## Findings checked against source and captures

| Priority | Evidence | Direction |
| --- | --- | --- |
| P0 | A two-fan Panasonic appears in the hero, dialog and linked drawing. An invented HW range appears in the footer and calculator label. Three 768 px posters have identical SHA-256. | Use one real single-fan reference throughout. Present Hochwald as a fictional installer. |
| P0 | `aquarea.js:47–86` uses sharp boxes, cylinders and 39 rectangular fins. `lighting.js` uses three cards in a box. `studio.js:106–117` sets ACES exposure 1.32 and 1024 px shadows. | Model folded sheet, genuine grilles, connections, rounded highlights and neutral materials. Compare the reconstruction against explicit dimensions. |
| P0 | The narrative explains airflow and water but has no refrigerant property data, cycle or thermodynamic plot. | Ground the explanation in R290 states, energy conservation and a labeled model. |
| P0 | The workflow checks out the triggering revision and archives **all of HEAD**. Both main and presentation can trigger deployment. It replaces only the Hochwald subtree with dist. | A future presentation deploy can revert unrelated public portfolio work. Build the portfolio from main and overlay the approved dist artifact. This needs separate approval. No workflow edit. |
| P1 | `home.js:19–25` fetches the same 1080p file as a blob on both viewports. The two house views share one context, while the product has its own. | Stream responsive media only if retained. Share one renderer. |
| P1 | `teardown.js:146,201` replaces the H1 across five chapter states, changes the canvas name and drives document scroll in playback. It throttles idle painting to about 25 Hz, but continues scheduling frames when the model is visible. | Keep one H1, use chapter text and stop rendering when idle. Let the reader control scrolling. |
| P1 | Mobile audit reported white brand text on paper at 1.09:1. The 7 px subline is 9 px on desktop. Brand label mismatch and missing source maps occur on both. The scrolled header itself has a dark fill, so the failure is state-dependent. | Ensure stable contrast before paint and at transitions. Keep visible and accessible names consistent. |
| P1 | Daytime stock, generated mist and film, stylized terrain and unrelated examples clash. The palette and fonts feel generic. Sources open as raw Markdown. Canonical, social image, structured data and a designed notice are absent. | Choose one world and one typographic system. Design sources and notice after art approval. |
| P1 | Ten legacy JS files are excluded from dist, as are old mist videos and many stock variants. The active renderer is r181. | Dist already avoids part of the archive cost. Separate source cleanup from transfer savings. |
| P2 | Simplified house silhouettes, cone trees, diagram icons and FAQ are serviceable. No sound pressure model is provided. | Retain plain-language caveats. Verify sound power and distance assumptions before showing estimates. |

Keep the dated price sources and visible arithmetic, explicitly modeled 20-year scenario, demo-only form, skip links, pausing, reduced motion, fallback images and local fonts strategy. The calculator smoke test checks 160 m² with partial insulation yields 12,800 kWh and divides by 3. It does not validate current tariffs.
