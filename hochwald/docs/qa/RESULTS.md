# Release measurements · 14 December 2026

A is Wärmebild, B is Prüfstand and C is Atelier. The [manifest](release.sha256) covers the 13-page production build. [Delivery checksums](handoff.sha256) identify the local handouts and archives. A checksum can match bytes. It cannot establish a creator or date.

## Cold navigation

Lighthouse 13.8.0, headless Chromium 156 on Linux with GPU disabled. A fresh browser per run, local HTTP/1.1, gzip, default simulated throttling and desktop preset. The selected run for each row is the middle LCP of three. [Summary and all 18 compressed JSON reports](lighthouse/). All measured network requests stayed on loopback. The first page load requested neither the graphics engine nor a GLB.

| Site | Profile | Run | Performance | Accessibility | Practices | SEO | LCP ms | Range ms | TBT ms | CLS | Bytes |
|---|---|---:|---:|---:|---:|---:|---:|---:|---|---:|---:|
| A | mobile | [1](lighthouse/A-mobile-1.json.gz) | 100 | 100 | 100 | 100 | 1731 | 1728–1879 | 21 | 0 | 348,217 |
| B | mobile | [2](lighthouse/B-mobile-2.json.gz) | 99 | 100 | 100 | 100 | 1880 | 1803–1881 | 0 | 0 | 324,163 |
| C | mobile | [1](lighthouse/C-mobile-1.json.gz) | 99 | 100 | 100 | 100 | 1958 | 1956–1981 | 16 | 0 | 298,166 |
| A | desktop | [1](lighthouse/A-desktop-1.json.gz) | 100 | 100 | 100 | 100 | 566 | 545–566 | 0 | 0 | 748,634 |
| B | desktop | [3](lighthouse/B-desktop-3.json.gz) | 100 | 100 | 100 | 100 | 425 | 408–427 | 0 | 0 | 324,163 |
| C | desktop | [1](lighthouse/C-desktop-1.json.gz) | 100 | 100 | 100 | 100 | 548 | 545–568 | 0 | 0 | 555,895 |

The weights count the entire audited navigation including lazy requests made before idle. In the [network tests](resilience.json), transfer to paint counts completed resources started by LCP. The Fast 3G test uses direct CDP emulation at 1.6 Mbps down, 750 kbps up and 150 ms latency, without CPU throttling. Lighthouse uses a different simulation.

| Site | Fast 3G LCP ms | Transfer through paint in bytes | First screen in bytes |
|---|---:|---:|---:|
| A | 1204 | 332,379 | 344,777 |
| B | 1060 | 306,040 | 320,725 |
| C | 1116 | 254,801 | 294,609 |

## Delivery and rendering

The [byte checks](budget.json) count all 18 website scripts compressed individually, including late-loaded functions and the generated copyright and source-map lines. They exclude the vendored engine. The 3D totals count the engine, Basis loader and WASM, HDR, tier model, two JSON payloads and the renderer. The JPEG and WebP illustrations are separate. Movies are independent review files. None is loaded by the website.

| Tier | GLB bytes | Full 3D bytes gzip | Full 3D bytes raw | Triangles | Peak draw calls | Largest texture side |
|---|---:|---:|---:|---:|---:|---:|
| Desktop | 1,755,924 | 1,905,035 | 3,801,103 | 146,324 | 40 | 1,024 |
| Mobile | 737,628 | 1,265,400 | 2,782,783 | 50,154 | 40 | 512 |

Both compressed totals and both model files fit the transport limits. The inclusive uncompressed mobile total is above 2.5 MB. The local server uses gzip. Verify actual delivery headers on an approved deployment. Draw counts are sampled after setup. A repeated render can reuse prepared content. The [production checks](graphics.json) covered 12 runs and 144 states in WebGL 2 and WebGPU with SwiftShader, one canvas and idle periods. The [lighting comparison](../reference/calibration.jpg) shows the remaining differences from the offline render. The housing uses orthographic step views. Highlights on metal vary across lighting engines.

## Scroll and interaction

For [normal desktop](scroll-desktop/) and [4× slowdown](scroll/) a CDP mouse gesture scrolls each page to its end. These are animation callbacks in a headless browser using the default prepared images. They do not measure display refresh directly. The final row forces a separate warmed software WebGL 2 disassembly, stepped with requestAnimationFrame. All traces retain every reported long task, frame timestamp, shift and local input sample.

| Route and width | CPU | Callbacks/s | p50 ms | p95 ms | Longest interval ms | Scroll tasks above 50 ms | Largest local interaction ms |
|---|---|---:|---:|---:|---:|---|---:|
| [A-1440](scroll-desktop/A-1440.json.gz) | 1× | 59.15 | 16.7 | 16.8 | 50.0 | None | 32 |
| [B-1440](scroll-desktop/B-1440.json.gz) | 1× | 58.08 | 16.7 | 16.8 | 83.3 | None | 32 |
| [C-1440](scroll-desktop/C-1440.json.gz) | 1× | 58.08 | 16.7 | 16.8 | 66.7 | None | 32 |
| [A-390](scroll/A-390.json.gz) | 4× | 57.55 | 16.7 | 16.8 | 83.3 | None | 232 |
| [A-1440](scroll/A-1440.json.gz) | 4× | 56.7 | 16.7 | 16.8 | 83.3 | None | 96 |
| [B-390](scroll/B-390.json.gz) | 4× | 55.31 | 16.7 | 16.8 | 133.3 | 104, 69, 94, 55, 65, 90 | 136 |
| [B-1440](scroll/B-1440.json.gz) | 4× | 54.59 | 16.7 | 33.3 | 116.6 | 67, 113 | 208 |
| [C-390](scroll/C-390.json.gz) | 4× | 56.81 | 16.7 | 16.8 | 116.7 | 85 | 112 |
| [C-1440](scroll/C-1440.json.gz) | 4× | 54.99 | 16.7 | 33.3 | 100.1 | 83, 51 | 120 |
| [A-1440-forced-gl](scroll/A-1440-forced-gl.json.gz) | 4× | 2.62 | 16.7 | 2133.3 | 4366.5 | 141, 119, 4366, 86 | — |

No unthrottled scrolling task exceeded 50 ms. The traces fell short of sustained 60 fps. Under the 4× slowdown the browser sometimes missed multiple frames while changing sections or presenting images. Some delays occur outside JS execution. The traces cannot assign each long task a single cause. The largest sum of layout shifts without a recent input during the default scrolling tests was 0.001838. That sum and Lighthouse CLS use different windows.

On forced software GL the scene rendered at 0.55 fps. The longest browser task took 4.366 seconds. This environment has no physical GPU. The site avoids automatic software 3D. There is a manual 3D switch and a still-image path. Test the presentation computer first. The [60 Hz recordings](recordings/) step time independently of rendering cost.

Local Event Timing measures interaction latency to the next paint. The API can omit durations below 16 ms. These samples cannot establish field INP. The [temperature tests](controls.json) compare 3,240 values and separately repeat 18 trusted supply clicks per site at 4× slowdown.

| Site | Clicks | Recorded | Median ms | Largest ms |
|---|---:|---:|---:|---:|
| A | 18 | 18 | 32 | 72 |
| B | 18 | 18 | 32 | 64 |
| C | 18 | 18 | 32 | 296 |

Earlier control runs after reusing diagram elements recorded peaks of 88, 240 and 440 ms. The 440 ms event appeared on Wärmebild, where the median in that run was 32 ms. Treat latency above 200 ms as an open risk. A time-stepped film cannot establish interaction speed.

The final full-page run included a 232 ms interaction with the house location on Wärmebild at 390 px and 208 ms for the header consultation button on Prüfstand at 1440 px. The separate temperature run recorded 296 ms once on Atelier. A follow-up opened [18 fresh presenter visits](placement.json) under 4× slowdown on local HTTP. It entered directly at the house. Each visit checked positions, the contact dialog, review credit and three temperature selections. The 216 location changes all produced the expected distance and sound values. The numbers below include touch and desktop. Event Timing records only qualifying samples. These direct-entry runs have different load conditions and cannot replace the full-page results.

Two temperature interactions on Wärmebild at 390 px took 384 and 424 ms. The first group included a 331 ms delay before processing. The second included 192 ms of processing. The timing API does not establish the cause of either delay.

The consultations count 36 openings. All were closed with Escape. A check of event types on Wärmebild at both widths confirmed that the button received a separate key release after each dismissal. The 72 timing groups include those returns to the button.

| Follow-up | Selections or openings | Timing groups | Median ms | Max ms | Over 200 ms |
|---|---:|---:|---:|---:|---:|
| Location | 216 | 216 | 40 | 128 | 0 |
| Consultation | 36 | 72 | 52 | 160 | 0 |
| Supply temperature | 54 | 54 | 88 | 424 | 2 |

## What the tests cover

- The build with Node 24.22.3 in the workspace, a clean source archive with Node 20.20.2 and the unpacked owner kit with Node 20.20.2 produced byte-identical manifests. The Node 20 tests started with no installed packages. Checked the hashes of all ten handoff files. After unpacking the five ZIP files, the kit reproduced the identical offline manifest. Both sample projects remained separate.

- [Measurements](../reference/README.md), [packed geometry](packed.json), [two camera paths](trajectory.json), [37 R290 comparisons](r290.json), [pressure and enthalpy](chart.json), [static copy ledger](copy.json) and [calculator checks](figures.json). The six physics tests included the two manual COP limits. A7/W35 gave 4.914 against 4.94. A2/W35 gave 4.339 against 4.10. This simplified cycle does not predict yearly efficiency.
- [2,060 captures](visual.json) across 320, 375, 768, 1280 and 1440 CSS pixels with reduced motion and graphics off. Checked the sections, part selections, dialogs, three placements, two reading levels and supplementary pages. Used contact sheets and full-size samples to inspect alignment. Reviewed the accessible text order. The desktop and mobile accessibility snapshots of each site matched the previous review after normalizing local port numbers. A separate pass with scripts disabled covered heading count, credit metadata, horizontal overflow and network requests on all 13 pages at five widths. Dynamic controls require JavaScript. The [keyboard checks](keyboard.json) recorded 1,828 Tab steps over 15 visits.
- [154 axe scans](axe.json) returned zero violations. The engine flagged 114 inconclusive contrast checks. [59 pixel comparisons](headers.json) sampled 948 HTML text runs over real backgrounds. The lowest sampled ratio was 4.69 to 1. These samples omit disabled text and SVG. [Chart and drawing checks](diagrams.json) measured 7,578 labels at 35 viewport sizes per site, including high values on the cost chart. The smallest sample was 11.13 CSS px. The label checks measured size and overlap. [Color-vision tests](contrast.json) cover the thermal ramp. Human WCAG evaluation and spoken assistive technology remain outstanding.
- [Firefox 153](engine-firefox.json) and [WebKit 26.5](engine-webkit.json) covered 24 fallback visits at four widths. The [unpacked studio](studio.json) created two independent sets, two offline copies and three print sheets. Firefox and WebKit opened the [local files](portable-firefox.json) directly with the network blocked. Managed [Chromium](portable-chromium.json) blocked local navigation. Its tests used an intercepted loopback origin with the extracted bytes. The Windows launchers were inspected. Only the Node commands ran on Linux.
- [Frame checks](motion-v4.json) covered every timestamp and adjacent pair in the two QA films. Visually inspected station changes and larger differences. The [four edits](media.json) are 30-second, silent H.264 films. The visible header matched the credited design on all 7,200 frames. The films are time-stepped browser captures.
- No physical phone, dedicated GPU, live installation, assistive device, production host or field data was available. The [independent review](REVIEW.md) records simulated roles and the changes made in response.
