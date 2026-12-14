# From the model to the review files

For a new installer, use the [local studio](../../heatpump/README.md). You can change the name, text, order of the studies and the three example homes without touching a model. The commands below are for maintaining the reference equipment and remaking the artwork in the repository. Work in a separate copy of `hochwald/`. Some commands replace derived files. Keep originals and previous working frames.

## Render and export

Prepare the [unit and both glTF files](../blender/README.md), [R290 table](../physics/README.md), [studio lighting and drawing inputs](../directions/README.md) and [browser tools](../qa/README.md). Use the same Blender environment and a separate Python 3.12 environment for post-processing. In addition to the packages in those guides, the part matching step uses SciPy 1.17.0 (BSD). The Javascript build of the renderer uses esbuild 0.27.4 (MIT). Prebuilt files are committed. A fresh checkout needs none of these tools for the normal website build.

```sh
export HOME="$PWD/_work/env/bpy_home" XDG_CACHE_HOME="$PWD/_work/env"
export OPENBLAS_NUM_THREADS=1
bp="$PWD/_work/env/blender/bin/python"
"$bp" tools/blender/story.py
"$bp" tools/blender/thermogram.py
"$bp" tools/blender/details.py --width 1360
"$bp" tools/blender/residence.py --width 1650 --light day
"$bp" tools/blender/residence.py --width 1650 --light evening
"$bp" tools/blender/routes.py
HW_DETAIL=desktop "$bp" tools/blender/pieces.py
HW_DETAIL=mobile "$bp" tools/blender/pieces.py
node tools/production/parts.mjs
python3 tools/production/parts.py
export PYTHONPATH="$PWD/_work/env/boards:$PWD/tools/directions:$PWD/tools/blender"
python3 tools/production/plates.py
python3 tools/production/zones.py
python3 tools/production/type.py
node tools/production/vendor.mjs
node tools/production/mark.mjs
npm run build
node tools/production/crops.mjs
npm run demo
```

- Story, detail and route renders can reuse existing frames. After geometry or lighting changes, move those previous renders into a dated backup before starting. Check the camera data and the matching PNGs under `_work/v4/` together.
- The two part passes label source triangles and decode both optimized models. The Python step associates their centroids and checks the distance. The crop pass reads the current build to choose a common frame for both detail levels. Check the part identifiers and pivot positions after any topology change.
- The drawing mode uses the evaluated geometry and edge projections. The thermal view uses named material zones in an EXR and applies the selected operating point in the browser. Physical temperature is modeled. Glare, occlusion and illumination are rendered.
- The [profile](../../heatpump/profiles/vwl75/profile.json) ties together the manual, geometry, views and operating points. Changing the appliance requires [separate research](../../heatpump/NEXT.md) and a new calibration.

Keep the demo running locally. From a second terminal in the same folder, use the new build to capture the inspection images, the presentation tiles and the social cards. Apply the rights metadata again after each export. Verify the review plates and reference images. Never include a manufacturer's photograph, logo or drawing.

```sh
export DEMO_URL=http://127.0.0.1:4173/
python3 tools/production/inspection.py
python3 tools/production/cards.py
node tools/production/mark.mjs
npm test
```

## Film, speaker sheet and packages

Complete the release checks, including `npm run qa -- motion`, before editing the films. This generates the two A sequences under `_work/capture/`. Serve a fresh local build on port 4173. Use a single capture process if measuring performance. The source frames and browser caches stay out of version control.

```sh
export DEMO_URL=http://127.0.0.1:4173/
python3 tools/production/showreel.py all
python3 tools/qa/media.py
python3 tools/production/guide.py
python3 tools/production/handout.py
(cd docs/submission && sha256sum README.md *.jpg Hochwald-P01.mp4 > SHA256SUMS && sha256sum --check SHA256SUMS)
npm run portable
```

The film editor also accepts `grab` for the short interactions, `studio` for the Atelier disassembly, `stills` for the six photographs, or `edit A`, `edit B`, `edit C` and `edit ABC` for individual cuts. It writes one combined film to the submission draft. All four marked cuts are in `_work/handoff/`. Use `python3 tools/qa/media.py ABC` to check just the public film and six stills. The checker compares the visible credit on every decoded frame with the appropriate design's still, and checks MP4 timing, attribution and JPEG metadata.

The local editor's **Ansichtsblatt erstellen** opens a print view. It uses the selected project's title, study order and a short review code. In the repository, `handout.py` captures that view as a tagged PDF, adds author metadata and checks the page count, credit, margins, links and images. The default export is `_work/handoff/Hochwald-P01.pdf`. Use `--project waldhaus --code P02` to export another local study. Only the original P01 sheet and matching film go into `Hochwald-P01.zip` alongside `RIGHTS.txt`.

Review the new files, the rights scope, the current submission description and the 90-second guide. Include the intended kit files in the Git index before packaging. Use the exact new folder printed by `npm run portable`. Choose an unused destination under `_work/`.

```sh
python3 tools/production/package.py _work/handoff/Hochwald-Offline --dest _work/delivery --media
(cd _work/delivery && sha256sum --check SHA256SUMS)
```

Open the ZIP files in new folders. In the owner kit run `npm test` and `npm run portable` with no packages installed. Compare the output manifests with the original build and portable copy. Test the owner editor with `python3 tools/qa/studio.py "/path/to/unpacked/kit"`. Test the offline copy from `START.html`, including changing sites and revisiting the calculator. Review the films at normal speed and inspect the scene changes frame by frame.

Keep the owner kit for editing. A marked film contains fewer reusable materials than either interactive package. Public branches expose source files. A review identifier and the [rights notice](../../docs/REVIEW.md) communicate intended use. The file hashes help match copies. None of those measures controls access.
