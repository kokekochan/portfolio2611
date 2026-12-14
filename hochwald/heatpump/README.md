# One heat pump, three sites

Use Node.js 20 or newer. From the `hochwald` folder, start with **`npm run studio`**. No packages to install for the editor, demos or website build.

## Make another presentation

1. Open [the local editor](http://127.0.0.1:4174/) while the command is running. It works on your own computer.
2. Enter a fictional installer, trade and first sentence. Pick which of the three designs appears first. Open **Drei fiktive Häuser anpassen** to edit the sample homes. Keep house descriptions consistent with the figures. Use short names and plain text.
3. Choose **Drei Entwürfe erstellen** and then **Präsentation öffnen**. Each run gets a new directory under `_work/projects/`. The editor lists previous runs below the form. Click **Als Vorlage** to make a variation without changing the saved version.
4. Choose an entry point and review code. **Entwürfe** switches between the three designs. The credit at the top or Alt + Shift + D takes you back. Use a short code without names or email addresses. Share your screen or a marked recording.
5. Press Ctrl + C in the terminal to stop. Back up `_work/projects/` yourself. Git ignores it. The editor is separate from all published pages. Nothing uploads or deploys.

To show the original Hochwald version use **`npm run demo`** and open [the three designs](http://127.0.0.1:4173/demo/). Keep the terminal open. To start on a different port, run `npm run heatpump -- demo hochwald 4180`. A full-size browser with graphics acceleration gives the best 3D view. There are also prepared illustrations and an accessible part list.

| Site | Start | Try first |
|---|---|---|
| Wärmebild | `/` | Move the heat lens. Open the unit. Switch to Fachansicht. |
| Prüfstand | `/pruefstand/` | Change the projection. Examine a dimension. Scrub the compressor. |
| Atelier | `/atelier/` | Move the key light. Look at a close-up, then compare sound at the bedroom. |

Every design includes its own German sources, making-of and rights pages. The [review guide](../docs/REVIEW.md) covers rights and sharing. The three sites use the same verified appliance data and calculators.

## Leave a review copy

In the editor, choose **Ansichtsblatt erstellen**. Choose Hochwald or one of your saved studies and enter the same review code you showed in the meeting. The three panels use your chosen order. The additional studies have a project heading and neutral preview images. Use **Drucken / PDF** and select A4 portrait, default scale, with browser headers and footers off. Read the resulting PDF before sending. It carries your name, the code and the rights notice. No project directory, contact form or online service is needed by the recipient. The images and text can still be copied.

## Optional commands

Run these in order for a new fictional installer. Change `waldhaus` each time.

```sh
npm run heatpump -- new waldhaus "Waldhaus"
npm run heatpump -- check waldhaus
npm run heatpump -- demo waldhaus 4181
```

You can edit `_work/projects/waldhaus/project.json` and then run `npm run heatpump -- build waldhaus`. Only this project's `dist` is replaced. Do not edit the generated files. Set `base` to a final HTTPS directory only for an authorized release. New drafts omit canonical links and request no indexing. This setting offers no access control.

`npm run build` generates the original three designs and presentation desk in `dist/`. The installer record is [hochwald.json](projects/hochwald.json). The price sources, model assumptions and design settings are in [calculator.js](../assets/js/calculator.js) and [config.js](../assets/js/config.js). Run the review checks before sharing a new version, especially after changing names, text or prices. View it on the machine used for the presentation.

## Change the heat pump

`npm run heatpump -- product neues-geraet` creates a blank, private intake in `_work/intake/neues-geraet/`. Follow [NEXT.md](NEXT.md). Only the Vaillant aroTHERM plus VWL 75/8.1 A 230V has a verified [adapter](profiles/vwl75/profile.json). A different physical product requires its own reference check, model, disassembly, fluid data, calibrated illustrations and terms. Renaming a file cannot produce a verified product.

The local editor only accepts installer copy, the order of the editions and fictional house data. It cannot change credit, product identity, ratings, trademarks, sources or licenses. [check.mjs](check.mjs) compares the model, manual, known screw counts, COP points, 37 oracles and dimension report during every build. Full reconstruction and fresh solver checks have separate dependencies documented under [tools/blender](../tools/blender/README.md) and [tools/physics](../tools/physics/README.md).
## Offline copy

The prepared owner kit contains a compiled copy of the offline scripts. Tick **Offline-Kopie anlegen** in the editor and use the path it shows after the build. Open `START.html` from that folder. Keep all the files together. It works offline, including the diagrams, catalogue, calculator and prepared stills. Source links lead to the web and need a connection. Use `npm run demo` for the full interactive 3D version.

A fresh repository checkout needs the optional developer tool once before exporting. In `hochwald/`, run the following, then restart the editor.

```sh
npm install --prefix _work/env --no-fund --no-audit esbuild@0.27.4
npm run portable
```

Use `npm run portable -- waldhaus` to generate another named draft. The exporter prints the path to `START.html`. The original study goes into `_work/handoff/`. Named studies stay with their own projects. A repeat run creates a new folder. The cached script bundle is checked against the source before use. After changing JavaScript, repeat the developer setup if necessary.

Use these files for your own presentation. A local folder with images and scripts is still copyable. To leave a viewer with a review sample, prefer the marked video.
