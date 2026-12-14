#!/usr/bin/env bash
# Run in hochwald/. Only the release GLBs are copied into assets.
set -euo pipefail
export PATH="$PWD/_work/env/ktx/bin:$PWD/_work/env/node_modules/.bin:$PATH"
export HOME="$PWD/_work/env/bpy_home"
mkdir -p "$HOME" assets/models
level=${1:?expected desktop or mobile}
case "$level" in desktop) id=0 ;; mobile) id=1 ;; *) exit 2 ;; esac
dir="_work/export/$level"
if [ "${2:-}" != --reuse ]; then
    HW_DETAIL="$level" _work/env/blender/bin/python tools/blender/web.py
fi
gltf-transform dedup "$dir/source.gltf" "$dir/dedup.glb"
gltf-transform prune "$dir/dedup.glb" "$dir/prune.glb"
gltf-transform weld "$dir/prune.glb" "$dir/weld.glb"
gltf-transform instance "$dir/weld.glb" "$dir/instance.glb" --min 4
gltf-transform uastc "$dir/instance.glb" "$dir/normals.glb" --slots normalTexture --rdo --rdo-lambda 1.5 --jobs 2
gltf-transform etc1s "$dir/normals.glb" "$dir/surfaces.glb" --slots '{baseColorTexture,occlusionTexture,metallicRoughnessTexture}' --quality 235 --jobs 2
# meshopt performs quantization before compression. Preserve sub-mm sheetwork.
gltf-transform meshopt "$dir/surfaces.glb" "$dir/unit.glb" --quantize-position 16 --quantize-normal 12 --quantize-texcoord 15
gltf-transform validate "$dir/weld.glb" > "$dir/validation.txt"
gltf-transform inspect "$dir/unit.glb" --format csv > "$dir/inspect.txt"
cp "$dir/unit.glb" "assets/models/unit-lod$id.glb"

node tools/production/mark.mjs models
