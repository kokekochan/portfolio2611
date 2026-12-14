# Rebuilding the unit

Run these commands from `hochwald/`. The reconstruction is parametric. The CAD-like dimensions refer to the outside of the case. Scripts use mm, then convert to metres once at the Blender boundary. The export maps (x, y, z) to (x, z, −y). The renderer and the models are independent of the existing site.

## Local tools

- Python 3.13 for [bpy 5.3.1](https://pypi.org/project/bpy/5.3.1/) (Blender GPL), NumPy (BSD) and Pillow (HPND). Use a separate environment for tools. System Python 3.12 with PyMuPDF (AGPL), Pillow, NumPy and Playwright (Apache 2.0) is sufficient for QA.
- Node 24, [glTF Transform 4.5.1](https://gltf-transform.dev/) (MIT), three.js 0.187.0 (MIT), meshoptimizer (MIT), [KTX-Software 4.4.2](https://github.com/KhronosGroup/KTX-Software/releases/tag/v4.4.2) (Apache 2.0, includes third-party notices). Unpack the official Linux x86_64 tarball under `_work/env/ktx/` with `bin/ktx` and `lib/` next to each other. The tarball SHA-256 is `a8781bad05f9624edbf910b7f258cd0a4ba7d3e63b49ecc0a0ab440bf6a0a245`.
- [Studio Small 09](https://polyhaven.com/a/studio_small_09), Sergej Majboroda, Poly Haven, [CC0](https://polyhaven.com/license). Save the [1K HDR](https://dl.polyhaven.org/file/ph-assets/HDRIs/hdr/1k/studio_small_09_1k.hdr) as `_quellen/studio_small_09_1k.hdr`. SHA-256 `e7cfda5f4e98e623db12b8bfd0184e048488e4855d9c83e2751fb44a32e80c45`. Place the [reference manual](../../docs/reference/README.md) at `_quellen/vaillant/1522029.pdf` for the private comparisons. No manufacturer files are bundled.
- The QA labels use the system DejaVu Sans and Sans Mono fonts under the [DejaVu license](https://dejavu-fonts.github.io/License.html). Chromium and SwiftShader are local test tools. The software GPU flags are for an isolated local test process only.

```sh
python3.13 -m venv _work/env/blender
_work/env/blender/bin/python -m pip install bpy==5.3.1 pillow numpy
npm install --prefix _work/env --no-fund --no-audit @gltf-transform/cli@4.5.1 three@0.187.0 meshoptimizer@1.3.0
export HOME="$PWD/_work/env/bpy_home"
mkdir -p "$HOME"
_work/env/blender/bin/python tools/blender/assembly.py save proofs
_work/env/blender/bin/python tools/blender/assembly.py calibrate
_work/env/blender/bin/python tools/blender/assembly.py preview
python3 tools/qa/registration.py
tools/blender/pack.sh desktop
tools/blender/pack.sh mobile
python3 tools/qa/packed.py
```

The neutral shoot and spread shoot use fresh scenes. `HW_THREADS` defaults to 4. The geometry is rebuilt from source each time. The saved .blend, Cycles frames, bake fields, pre-compression validation reports and final glTF inspection tables stay in `_work/`.

## Export contract

- The studio mesh contains folded sheets and separate hardware. The two lighter variants reduce radial segments, small parts and bevels. A periodic normal map replaces the 384-repeat fin array. Circuit traces and orange peel are deterministic height fields baked to tangent-space normals. The material response, acoustic jacket, tubing, screws and component internals are reconstructions.
- Cycles bakes local ambient occlusion, pointiness, and short-range inside occlusion (a thickness proxy) onto the evaluated vertices of each rigid group. These index a padded color and ORM lookup by finish. Standard occlusion, roughness and metallic stay in R, G and B. Repeating normal maps use a second UV set. Its repeated coordinates intentionally extend beyond [0,1] and are kept in float when necessary.
- A second bake traces the whole closed enclosure. The extra `_CLOSED` scalar controls light reaching the recesses. Fade it to 1 as the housing opens. This keeps the static shadows off the separated components. Use the separate fan parent as the pivot. Quantization recenters the child meshes. Screw instances must be matched by position because the optimizer can reorder them.
- glTF Transform runs dedup, prune, weld and instance. It encodes normal tiles with UASTC and base/ORM with ETC1S. Meshopt quantizes and compresses the geometry. The validator checks the welded source before compression. The browser test checks the actual packed files, including KTX2, meshopt and all instances.

## Reproduce the comparison

Serve this directory **locally only** at 127.0.0.1:3100. In another shell run `python3 tools/qa/model.py` and `python3 tools/qa/calibration.py`. The harness uses the same camera, three shaped lights, the same studio environment and AgX. A single three.js RenderPipeline applies GTAO and SMAA. The browser uses approximated area lighting and a prefiltered environment. Cycles uses multiple bounces and a higher contrast look. Differences at grazing angles, thin highlights and recesses remain visible in the [comparison](../../docs/reference/calibration.jpg). [Geometry](../../docs/qa/geometry.json) reports model primitives separately from total draw calls including post-processing. [Lighting](../../docs/qa/lighting.json) measures opaque pixels away from the silhouette. Neither test predicts production frame rate.
## Checking packaged assets

The packing script also runs `compact.py`. It removes two unreferenced accessors left by transform quantization on the 16 screws. The retained meshopt and KTX2 payloads stay byte-for-byte identical. The uncompressed welded stage uses the general glTF validator. The final GLBs use instancing, meshopt and Basis. The validator bundled with glTF Transform 4.5.1 does not implement those three extensions and reports unsupported types and unreferenced entries. `tools/qa/packed.py` matches these diagnostics to actual extension references and rejects unrelated findings. It also checks each embedded texture via `ktx validate -g -e`. `tools/qa/travel.mjs` decodes positions on both levels. The production renderer test covers actual rendering in both back ends.
