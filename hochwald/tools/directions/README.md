# Rebuilding the three Gate A boards

Run from `hochwald/`. The [review folder](../../docs/directions/README.md) contains everything needed to judge the directions. This directory is a separate 1,920 × 1,080 layout and rendering tool. The existing homepage does not load it.

## Inputs and licenses

- Start with the [assembly and studio setup](../blender/README.md), including bpy 5.3.1, the CC0 studio map, the checked [assembly manifest](../../assets/models/assembly.json) and the [R290 table](../../assets/data/r290.json). See [physics](../physics/README.md) for calculation limits and regeneration. The board renderer has no dependency on manufacturer photos or manuals.
- The mark in the header comes from the existing project file `assets/brand/hochwald-mark.svg`. Six local font files cover five families. The [manifest](fonts/sources.json) records the source URLs, original SHA-256 digests, transformations and licenses. Check the [Bricolage Grotesque](fonts/bricolagegrotesque-OFL.txt), [Onest](fonts/onest-OFL.txt), [IBM Plex Sans](fonts/ibmplexsans-OFL.txt), [Source Code Pro](fonts/sourcecodepro-OFL.txt) and [Source Serif 4](fonts/sourceserif4-OFL.txt) SIL OFL 1.1 notices. The two reserved-name families retain the original binaries. `fonts.py verify` checks the German characters, including U+202F, and the original source hashes. Its first run needs the Google Fonts source repository or a populated `_work/fonts/` cache.
- Offline tools used here include Python 3.12, NumPy 2.3.5 (BSD), Pillow 13.0.0 (MIT-CMU), fontTools 4.61.1 and Brotli 1.2.1 (MIT), Playwright 1.62.0 (Apache 2.0), Chromium 156 (BSD and third-party notices) and PyMuPDF 1.26.6 (AGPL). OpenEXR 3.5.5 and OpenColorIO 2.6.0 are BSD-licensed. ModernGL 5.13.0 and glcontext 3.2.0 use MIT. OpenCV 5.1.0 uses Apache 2.0 with third-party notices. The machine has EGL through Mesa and FFmpeg 7.1.5 with libx264 (GPL build). No executable or encoder is included in the review kit.

## Render the physical inputs

Use the Python 3.13 environment prepared for the model. The studio render uses the full geometry. The hidden-line shader uses the evaluated desktop mesh. EXR lighting sweeps can resume from complete passes. Use a fresh output folder if changing lighting or geometry.

```sh
export HOME="$PWD/_work/env/bpy_home"
export XDG_CACHE_HOME="$PWD/_work/env"
export OPENBLAS_NUM_THREADS=1
bp="$PWD/_work/env/blender/bin/python"
"$bp" tools/blender/directions.py a-hero a-heat --scale 1.375 --samples 26
"$bp" tools/blender/directions.py a-spread a-pack a-pack-heat c-hero c-spread c-ring c-macro --scale 1.125 --samples 22
"$bp" tools/blender/lightwalk.py c-hero c-ring c-macro --samples 10
HW_DETAIL=desktop "$bp" tools/blender/drawing.py
```

The main Python interpreter has Pillow, NumPy, Playwright, PyMuPDF and fontTools. Install the extra rendering dependencies in the ignored environment. Keep the 3.12 modules separate from Blender.

```sh
python3 -m pip install --target _work/env/boards --no-deps opencolorio==2.6.0 OpenEXR==3.5.5 moderngl==5.13.0 glcontext==3.2.0 opencv-python-headless==5.1.0.95 brotli==1.2.1
export PYTHONPATH="$PWD/_work/env/boards:$PWD/tools/directions:$PWD/tools/blender"
python3 tools/directions/drawing.py
python3 tools/directions/develop.py
python3 tools/directions/fonts.py verify
python3 tools/directions/contrast.py
```

## Capture and review

Serve `hochwald/` locally for the headless checks with `python3 -m http.server 3100 --bind 127.0.0.1`. Use the export settings above in the shell that runs these commands. The uncompressed masters stay in `_work/boards/films/`.

```sh
python3 tools/directions/proof.py --release --print
python3 tools/directions/legibility.py
python3 tools/directions/filming.py
python3 tools/directions/separate.py
python3 tools/directions/atelier.py
python3 -c 'from filming import encode; [encode(k) for k in "ABC"]'
python3 tools/directions/edition.py
python3 tools/directions/motion.py
python3 tools/directions/edition.py zip
python3 tools/directions/check_edition.py
```

The PDF preserves text and vector elements. Only studio RGB image streams are recompressed, preserving their color profiles and alpha masks. Each exported page is rendered back to 1,920 × 1,080 and compared with its screen proof. Three links on the first page jump to the corresponding chapters. The ZIP at `_work/boards/Hochwald-Gate-A.zip` contains the local viewer, contact sheets, images, films, PDF, mark, viewer font, font notices and `RIGHTS.txt`. The edition step runs `credit.py`. It checks decoded JPEG pixels and the SHA-256 of each video packet before adding metadata. Run the motion report after this step so the hashes match the tagged films. It is assembled from an explicit file list.

## How to read the tests

- **A.** The aperture exposes actual projected tubes. The cold cutaway removes the fin pack to reveal six registers. The surface gradient on the compressor maps the sampled compression process onto the shell as a teaching aid. The shades include occlusion and form. Read the numeric refrigerant states for temperature. The nominal color scale interpolates in linear RGB. [Contrast tests](../../docs/qa/contrast.json) check 1,001 points in normal vision and in full-severity protanopia and deuteranopia simulations using [Machado, Oliveira and Fernandes](https://www.inf.ufrgs.br/~oliveira/pubs_files/CVD_Simulation/CVD_Simulation.html).
- **B.** The shader uses an orthographic depth buffer, normals and part indices to detect edges. Line weights and hatching follow the visual conventions of technical drawing. The compressor section is schematic. The 16 T20 screws rotate and translate about their own axes. Both grille groups release before the grille. Leader marks use the same transformed positions as the screws. Turn counts, distances and the ten-second timing are illustrative.
- **C.** A fixed camera sees seven independently rendered lamp positions per shot. Dimming their contributions in linear light preserves reflections, depth of field and shadows. AgX and its Medium High Contrast look are applied after mixing. Each base EXR goes through the same display transform and is checked against its original PNG before animation.
- [Text](../../docs/qa/legibility.json) uses the contrast at interior pixels of rendered glyphs, including photograph backgrounds. This is a check on the stills. [Motion](../../docs/qa/motion.json) checks each presentation timestamp and decoded frame at 60 fps, as well as compression against the uncompressed YUV 4:2:0 reference. Local strips cover consecutive frames around releases, transitions and digit changes. The full sample logs remain in `_work/boards/decoded/`.
- [Review checks](../../docs/qa/edition.json) cover keyboard actions, native media controls, playback, seeking, reduced motion, local-only requests and a no-script layout. Managed Chromium blocks `file:` navigation. The extracted kit was checked through a loopback server restricted by the test to its own directory. These tests make no claim about real-time production speed, physical phones or GPU hardware.
