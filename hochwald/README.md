# Hochwald Wärmetechnik

Three working German sites for one fictional heat pump installer. Concept and art direction by Juno Henseler. Implementation with AI agents in Codex under her direction. The equipment is a reconstruction of the VWL 75/8.1 A 230V. This is an independent work sample.

## Show the sites

Use Node.js 20 or newer. From `hochwald/`, run **`npm run demo`**. Open [the presentation desk](http://127.0.0.1:4173/demo/) on this computer. The demo and editor need no package installation. Stop either process with Ctrl + C.

| Design | Direct local link | Try this |
|---|---|---|
| Wärmebild | [Thermal lens](http://127.0.0.1:4173/?demo=P01) | Move the lens between cold and hot pipes, then open the machine. |
| Prüfstand | [Engineering drawings](http://127.0.0.1:4173/pruefstand/?demo=P01) | Compare all three projections. Scrub the compressor and watch the pressure marker move. |
| Atelier | [Daylight](http://127.0.0.1:4173/atelier/?demo=P01) | Move the light across the casing. Open a close-up and move the unit at the house. |

The desk lets you start directly at a chapter. Use **Entwürfe** to change designs or **Alt + Shift + D** to return. A code like `P01` appears on the page and in the URL. Keep names and contact details out of it.

The [one-page cue sheet](docs/PITCH.pdf) and [presentation guide](docs/PITCH.md) include a German walk-through and a 90-second route. For a follow-up use the **marked video** or choose **Ansichtsblatt erstellen** in the editor to print a matching one-page PDF. Keep the editor, models and working files on your own computer. [Rights and review](docs/REVIEW.md) · [copyright notice](RIGHTS.txt)

## Make three more

Run **`npm run studio`** and open [the local editor](http://127.0.0.1:4174/). Use **Als Vorlage** to make a variation. The editor saves each new set under `_work/projects/`. Back up these folders. The technical record stays attached to the reference appliance. See [the editor guide](heatpump/README.md) for portable copies and [the product intake](heatpump/NEXT.md) for a different appliance.

## Verify the work

- `npm run build` generates 13 static pages in `dist/`. Only this output is intended for serving. No editor or submission materials are included.
- `npm test` runs the dependency-free checks. `npm run qa` runs the [full suite](tools/qa/README.md) with the documented development tools.
- [Reference evidence](docs/reference/README.md) · [Blender pipeline](tools/blender/README.md) · [R290 model](tools/physics/README.md) · [independent review](docs/qa/REVIEW.md) · [artwork and film production](tools/production/README.md)

Unabhängige Konzeptstudie. Keine Verbindung zu Vaillant. Vaillant und aroTHERM sind Marken ihrer jeweiligen Inhaber.
