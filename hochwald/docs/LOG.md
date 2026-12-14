# HOCHWALD v4 · work log

## 13 December 2026 · Setup

- Confirmed the branch tip from GitHub and started the isolated development branch from `d8c55b519c774b5058b9463911511d832b2335f5`. The presentation workflow publishes the entire checked-out portfolio. Left it untouched.
- The existing build passes, including the calculator check. Served its unmodified output locally for a baseline. No GPU device is exposed. Browser graphics use software rendering.
- Created a private source area and a local development environment under the ignored work directory. The system Blender is 4.3.2. The project pipeline uses bpy 5.3.1 in a separate Python 3.13 environment.

## 13 December 2026 · Research and modeling

- The current manual and family photos are private. The old March URL is unavailable. Corrected the Annex E pages, casing finish and rear port geometry in docs/reference/. No true top drawing exists in section 5.3. Check plan dimensions against the underside.
- Reviewed timestamped frame samples from the seven starting references and eleven further product sites. See docs/BENCHMARK.md, including access limits. While the browser ran, built the casing and measured air path, then the compressor, water and control assemblies.

## 13 December 2026 · Assembly

- Saved the procedural assembly locally in `_work/hochwald.blend`. The Cycles model has 460,214 triangles, including the corrugated fin array. Measured 14 lengths on the evaluated geometry. The worst difference was 0.5 mm at the hub.
- Checked all five orthographic silhouettes. Separate public dimension overlays from the private manual comparisons. Pulled the front panel farther along the removal axis to reveal the impeller in the spread view.

## 13 December 2026 · Browser model check

- A first software WebGPU test returned a backend name but blank pixels. Dropped the Vulkan surface override, waited for the queue and added image checks. Tested both compressed GLBs in the closed and separated poses on both backends. All eight captures passed. This is Chromium on SwiftShader, with no physical GPU or phone.
- The model initially looked too bright inside the grille. Added a second Cycles visibility bake for the closed case and calibrated three area lights against a matched 78 mm Cycles view. The mean RGB difference between WebGL 2 and WebGPU is 1.23 levels out of 255. Reflections, especially on the lid, still differ from the offline reference.
- Added a parent around the fan pivot so mesh quantization cannot move the axis. Checked 16 instanced fixings, overall bounds, both geometry budgets, five embedded KTX2 textures per file and the decoded pixels. See docs/qa/ and tools/blender/README.md. No production page code changed.

## 14 December 2026 · Physics

- Generated the saturation dome, eight isotherms, 108 complete cycles and intermediate process samples with CoolProp 8.1.0. All 37 Appendix B values agree within 0.20%. Both EN 14511 comparisons are within 10%. Retained 0.70 efficiency.
- Explicitly normalized the air balance to 1 kW input and the maximum published air volume. No unit output curve is inferred. See tools/physics/README.md for assumptions and limits.
- Checked the independent SVG plot across the full grid at 101 positions per process (43,632 samples). Checked native controls at three widths and both reading levels. The diagram does not start motion on its own.
