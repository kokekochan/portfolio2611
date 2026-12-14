# Hochwald · three ways to explain a heat pump

**Draft for Juno’s review.** No merge or deployment. The presentation branch still triggers Pages.

**14 December · Free demo update.** The shared Hochwald URL will open on “Ihre Website zum Testen.” Select “Demo starten” to enter the disassembly without signing up. The review film, submission screenshots and earlier performance results predate this update. See [the log](LOG.md) for the new checks.

**Wärmebild** opens in daylight with an optional thermal view and the technical drawing Juno chose. **Prüfstand** opens with dimensioned drawings. **Atelier** uses moving light and close-ups. Each has a full German site with a disassembly, 37 searchable parts, a working R290 cycle, sound and cost comparisons, sources, making-of and rights pages. Hochwald is a fictional installer. The consultation demo sends nothing.

## Show it

Run **`npm run demo`** in `hochwald/` with Node 20+. Open the [presentation desk](http://127.0.0.1:4173/demo/) on that computer. Pick a chapter and a review code. **Alt + Shift + D** returns to the desk. Use the [90-second guide](https://github.com/kokekochan/portfolio2611/blob/codex/hochwald-v4/hochwald/docs/PITCH.pdf). The [six screenshots](https://github.com/kokekochan/portfolio2611/tree/codex/hochwald-v4/hochwald/docs/submission) and [30-second film](https://github.com/kokekochan/portfolio2611/blob/codex/hochwald-v4/hochwald/docs/submission/Hochwald-P01.mp4) show all three designs.

Run **`npm run studio`** and visit the [separate local editor](http://127.0.0.1:4174/) for a new installer, house examples and print handout. It saves a new folder per version. For a portable presentation, [export an offline copy](https://github.com/kokekochan/portfolio2611/blob/codex/hochwald-v4/hochwald/heatpump/README.md) and open `START.html`. It uses rendered views. Only the VWL 75/8.1 A 230V has been modeled and checked. Another appliance needs [new evidence](https://github.com/kokekochan/portfolio2611/blob/codex/hochwald-v4/hochwald/heatpump/NEXT.md).

## Checks

- **Build and evidence.** A clean Node 20 build and the unpacked owner kit reproduced the same files. All 14 documented dimensions were within 0.5 mm and 0.12% against limits of 2 mm and 1%. The top check uses the underside footprint. Hidden parts and pipe routes are reconstructions. No manufacturer artwork ships.
- **Model.** All 37 CoolProp comparisons passed the 1% test. COP matched both manual points within 6% against a 10% limit. Checked 108 operating points, 43,632 chart positions, 238 numeric text fragments, 360 links and 1,062 cost cases.
- **Interaction.** Captured 2,060 screenshots and reviewed layouts across 320–1,440 px. Tested 15 keyboard paths, reduced motion, data saving, Fast 3G, disabled graphics, Firefox and WebKit. In 18 follow-up visits, all 216 location changes gave the expected distance and sound level. All 154 axe scans reported zero violations. Checked 7,578 chart and drawing labels. Manual checks included reading order and text over photographs. WCAG conformance still needs human assessment.
- **3D and motion.** Checked 144 WebGPU and WebGL 2 states on software graphics. Compared all 1,822 adjacent pairs in the [two recordings](https://github.com/kokekochan/portfolio2611/tree/codex/hochwald-v4/hochwald/docs/qa/recordings) and inspected transitions. The opening uses rendered plates. Live 3D starts in the disassembly on supported systems. Metallic highlights differ from the Cycles reference.

## Budgets

Site scores and load times follow Wärmebild, Prüfstand and Atelier in that order. Each Lighthouse result uses the middle load time from three runs on that site and device. The local server uses gzip.

| Measure | Target | Observed |
|---|---|---|
| Mobile navigation, including critical path | ≤600 kB | 348.2 / 324.2 / 298.2 kB |
| Site JS, gzip, excluding three.js | ≤60 kB | 49.30 kB |
| 3D incl. engine, desktop and mobile | ≤5 and 2.5 MB | 1.905 and 1.265 MB transferred |
| Desktop triangles / peak draws / texture side | ≤350k / 120 / 2,048 px | 146,324 / 40 / 1,024 px |
| Mobile triangles / peak draws / texture side | ≤120k / 60 / 1,024 px | 50,154 / 40 / 512 px |
| Lighthouse performance, mobile | ≥90 | 100 / 99 / 99 |
| Lighthouse performance, desktop | ≥95 | 100 / 100 / 100 |
| Accessibility, best practices, SEO | 100 each | 100 / 100 / 100 minimums |
| Mobile LCP | ≤2.0 s | 1.731 / 1.88 / 1.958 s |
| Navigation CLS | ≤0.02 | 0 maximum |
| INP | ≤200 ms | No field data. Local input up to 424 ms. Prior peak 440 ms |
| Desktop scroll | 60 fps, no tasks >50 ms | 58.08–59.15 callbacks/s, no long tasks |
| Scroll with 4× CPU slowdown | 60 fps, no tasks >50 ms | 54.59–57.55 callbacks/s. 11 long tasks up to 113 ms |

This computer defaults to stills. The slower CPU tests exceeded the input target on some temperature, location and consultation actions. Forcing 3D under the same slowdown on software GL yielded 0.55 rendered fps. The longest task took 4.37 seconds. The full mobile renderer without gzip reaches 2.783 MB. Verify compression on the host. Hardware graphics, real phones, the Windows launchers, spoken screen readers and field INP remain untested.

[Full measurements and limits](https://github.com/kokekochan/portfolio2611/blob/codex/hochwald-v4/hochwald/docs/qa/RESULTS.md) · [Independent review and fixes](https://github.com/kokekochan/portfolio2611/blob/codex/hochwald-v4/hochwald/docs/qa/REVIEW.md) · [Reproduction steps](https://github.com/kokekochan/portfolio2611/blob/codex/hochwald-v4/hochwald/tools/qa/README.md)

## Before approval

- **Rights.** The [copyright notice](https://github.com/kokekochan/portfolio2611/blob/codex/hochwald-v4/hochwald/RIGHTS.txt), visible credit, file metadata and checksums document intended use. Public GitHub history makes the source and models downloadable. Share the marked film for follow-up. Keep private references and editable project copies off the web.
- **Deployment risk, finding 5.** The [workflow](https://github.com/kokekochan/portfolio2611/blob/codex/hochwald-presentation/.github/workflows/deploy-pages.yml) archives all of the triggering branch, then replaces the Hochwald directory. The base includes the current main commit. A later merge could restore older portfolio pages if main advances. Build the portfolio from main and add only the reviewed `hochwald/dist`. The workflow is unchanged. Merging into the presentation branch triggers Pages. Juno decides on that separately.
- **Credits.** The making-of credits Juno Henseler for concept and art direction and discloses the use of AI agents in Codex. The exact model version named in the brief could not be verified.
- **Awwwards.** The [entry draft](https://github.com/kokekochan/portfolio2611/tree/codex/hochwald-v4/hochwald/docs/submission) contains the description, credits, tools, six screenshots and one marked 30-second film. Nothing was submitted or purchased. Juno decides whether to enter after reviewing the terms and fee.
