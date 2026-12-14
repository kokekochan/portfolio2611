# Repeating the release checks

Run commands in `hochwald/`. The editor and website build need only Node.js 20+. The full QA suite uses additional tools. It writes public reports to `docs/qa/`, private evidence to `_work/` and regenerates `dist/`. Keep a dated copy of earlier reports if you need to compare two versions. Never run two builds against the same directory at once.

| Command | Scope |
|---|---|
| `npm test` | Build, input safeguards, preview server, arithmetic, asset budgets and copyright checks. No external dependencies. |
| `npm run qa` | Full automated pass in the order below. It runs its own temporary server on the loopback interface. |
| `npm run qa -- gallery keys` | Only selected groups. Supply one or more names. |
| `npm run qa -- report` | Rebuild and compare the current package with existing measurement files. Read any exceptions. This alone does not run the measurements. |

## Development setup

The tested host ran Linux, Node 24, Python 3.12, Chromium 156, FFmpeg 7.1 with libx264 and ffprobe, DejaVu Sans fonts and [KTX-Software 4.4.2](https://github.com/KhronosGroup/KTX-Software/releases/tag/v4.4.2). Put the KTX tools in `_work/env/ktx/bin` or set `KTX` to the absolute path of the `ktx` program. Set `CHROMIUM` if the executable is outside `/usr/bin/chromium`. Use the browser libraries appropriate to the host. A working software Vulkan and SwiftShader setup is needed for the graphics checks on machines without a GPU.

```sh
npm install --prefix _work/env --no-fund --no-audit three@0.187.0 meshoptimizer@1.3.0 @gltf-transform/cli@4.5.1 esbuild@0.27.4 lighthouse@13.8.0 axe-core@4.14.1
python3 -m venv _work/env/qa
. _work/env/qa/bin/activate
python3 -m pip install playwright==1.62.0 pillow==13.0.0 numpy==2.3.5 CoolProp==8.1.0 pymupdf==1.26.6
python3 -m playwright install firefox webkit
npm run qa
```

Allow a few GB of free space for browser caches, around two thousand thumbnails and the source frames. Some hosts restrict browser processes. Report those limits if a browser cannot start. `QA_ENGINES=webkit` runs the extra engine pass with WebKit alone. Specify `PYTHON` to use a different Python executable. The full pass expects all dependencies.

## What runs

| Group | Automated checks |
|---|---|
| `quick` | Production build, editor schema, loopback server and cache invalidation, calculator, three sound placements, roller, masks, pin locations, source maps and transfer limits. |
| `proof` | CoolProp R290 oracles and data freshness, glTF and KTX2, WebGL 2 and WebGPU fixtures, German numbers and internal links, log p-h component, projected clearances of both decoded models. |
| `performance` | Three unthrottled desktop scrolls using the normal fallback, then fourfold CPU slowdown on six full scrolls plus a forced software GL sample. Collects local Event Timing, layout shifts and repeated water control interactions. Checks every temperature on each diagram. Then three fresh Lighthouse audits per profile and site. Selects the median by LCP. Compressed JSON contains all runs. |
| `gallery` | The three designs, main controls, all 37 isolated parts, sections, readings, placements, calculator, dialogs and extra pages at 320, 375, 768, 1280 and 1440 px. Includes direct entry at the exploded view. Uses reduced motion and disabled graphics. Checks text overflow, pins, local network and browser errors. |
| `keys` | Keyboard-only visits at five widths, axe-core scans, color-vision simulations of the thermal ramp, and a pixel check of text over actual imagery, menus, headers and the review credit. Checks rendered SVG lettering at 35 viewport sizes per site, including high cost estimates and short screens. |
| `fallbacks` | Disabled graphics, simulated Fast 3G, data saving and WebGL 2 without WebGPU. |
| `engines` | Firefox and WebKit visits at four widths, using the prepared images. |
| `offline` | Generate a distinct offline copy. Start the editor in a disposable folder, create two sets of sites, verify the first remains unchanged and print three one-page handouts. Block outgoing requests and open the local files in Chromium, WebKit and Firefox. If Chromium policy disallows local files, report this and exercise those bytes through an intercepted loopback origin instead. |
| `graphics` | The production WebGPU and WebGL 2 paths, both detail levels, all three layouts, inspection modes, pipe route, idle and one-canvas checks. |
| `motion` | Step the production scroll and cycle controls at 60 samples per second, encode two marked MP4s, verify every timestamp, compare adjacent pixels and check state changes and chart coordinates. |
| `report` | Verify the manifest, count all scripts and renderer dependencies, compare measurements with limits, save `budget.json` and `release.sha256`. Exceptions are reported explicitly. |

The full proof uses the private reference PDF and orthographic renders when available. It also checks the material match when the original HDRI and calibration render are present. A clean checkout skips these two recaptures and retains the published evidence. See [measurements](../../docs/reference/README.md), [model production](../blender/README.md) and [thermodynamics](../physics/README.md). Never post composites with manufacturer drawings. In particular, the plan reference is the mirrored underside footprint. It cannot certify the top surface.

## Complete the manual review

- Compare each modified number or term with a dated primary source. Check the removal order and screw counts. Review the model assumptions, thermal scale in grayscale and color-vision simulations, reference registers and copyright credits.
- Look at `_work/qa/review/*.jpg`. Open questionable states at full size in `_work/qa/gallery/`. Check captions, legends, focus rings, reading levels, code stamp, sticky headers, menus, dialogs, small targets and the screen edges. Compare with `_work/qa/realtime/` and the engine screenshots.
- Read `reading.txt` in the desktop and phone galleries. Check the headings, state descriptions, results and units. Resolve axe findings and review inconclusive checks manually. Test with actual assistive technology and phones when available. Logs cannot certify WCAG conformance.
- Review both videos frame by frame. Check screw release, changes of direction, clipping, panel edges, pin visibility, valves, rolling piston, titles and the chart cursor. Inspect transitions in `_work/qa/motion/`. The 60 Hz render is an offline capture. Use the separate traces to discuss real-time behavior.
- For an independent review use the local release and only the mission, benchmark and completion criteria. Record which roles were simulated, what the reviewer tested, findings and action on scores below eight. See [review](../../docs/qa/REVIEW.md).
- Record each remaining miss and its cause or uncertainty. Label the machine, renderer, load conditions and omitted checks. Check sharing permissions and [review rights](../../docs/REVIEW.md). Do not merge or deploy during QA.

For a matching Linux release run `sha256sum --check ../docs/qa/release.sha256` from `dist/`. The receipt only identifies file contents. Different toolchains or edits can change the hashes.
