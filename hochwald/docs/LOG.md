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

## 14 December 2026 · Direction boards

- Made three views and one type and palette sheet per direction. All 12 stills use a 1,920 × 1,080 canvas. The three scenes in each direction use the same measured reconstruction. See [the comparison](directions/vergleich.jpg), [the 14-page PDF](directions/Hochwald-Gate-A.pdf) and [the review index](directions/README.md).
- A uses the R290 process samples. Removed the fins inside the aperture so the cold registers are visible. Fixed the unit position when 9,9 becomes 10,1. Separated the text layers during the change of scene. The model describes refrigerant temperature. It cannot provide a thermal survey of the housing.
- B draws the actual projected mesh. Added marks at the sixteen rotating screw origins and a separate cue for each of the two grille releases. Every panel waits for its last fastener. The closest frame edge remains 27 px outside the drawing. The compressor section is schematic.
- C uses seven independently rendered light positions per view. Re-rendered the first set so the simulated window does not block the studio lights. Cross-dimmed the lamps in linear light before applying AgX. The three base EXRs reproduce their PNGs within 0.3 mean channel levels out of 255 on opaque pixels.
- Verified German glyphs in six local font files and checked the thermal scale at 1,001 points, including two simulations of red-green color blindness. Cleared the grid behind two labels in B and increased the light behind C's navigation. Inspected 454 text runs across all stills. The smallest sampled contrast for normal text was 5.13 to 1. See [legibility](qa/legibility.json).

## 14 December 2026 · Review checks and Gate A

- The [three motion proofs](qa/motion.json) contain 600 H.264 frames each, exactly 10 seconds at 60 fps. All three are below 5 MB. Verified presentation timestamps and decoded all 1,800 frames. Reviewed consecutive frame strips at the releases, transitions, number changes and peaks in image difference. Compared every frame with its uncompressed YUV reference. This verifies the encoded studies. Real-time performance on physical devices remains untested.
- The first PDF compression attempt damaged background patterns. Replaced that operation with individual RGB stream compression, kept the alpha masks and checked all fourteen rendered pages against the screen layouts. Rechecked chapter links, selectable text and image dimensions. See [review QA](qa/edition.json).
- The archive at `_work/boards/Hochwald-Gate-A.zip` contains only the review material, mark, font and license material. Tested the extracted copy on loopback at 320, 375, 768, 1,280, 1,440 and 1,920 px with both motion preferences. Checked all 15 choices by keyboard, video playback and seeking at 375 and 1,440 px, and the no-script view at 375 px. Managed Chromium blocks direct file URLs. No external requests or horizontal overflow in these tests.
- Repeated the existing build, six physics tests, 43,632 chart positions and eight model renders on software WebGL 2 and WebGPU. The default portfolio startup check also passed at four widths and both motion settings. Review tooling is documented in [tools/directions](../tools/directions/README.md).
- **Gate A.** Recommended Wärmebild with Prüfstand as an optional drawing mode. Waiting for Juno's choice. No production page implementation, push, deployment or pull request.

## 14 December 2026 · Production begins

- Juno approved Wärmebild with the drawing mode, a reusable heat-pump process and several working demo sites. The release will keep that combination at the original address. Prüfstand and Atelier will also be complete visits. All three will use one factual record. The demo chooser is separate from the installer pages.
- Juno authorized a push of v4 and one draft PR into the presentation branch after verification. No merge or deployment.
- Staged ten orthographic disassembly views with camera poses and projected anchor locations. Checked the first seven Cycles frames, including visibility of the removed left panel.

- GitHub reports PUBLIC for the portfolio. Confirmed the repository already carries Juno's all-rights-reserved notice. After the new request for protection, held all public writes pending an informed choice. Added a bilingual notice preserving applicable exceptions and third-party rights.
- Juno explicitly chose the full public branch and one draft PR including copyright notices after learning about visibility. Keep an additional marked screen-share mode and a standalone marked recording. No deployment.
- Rechecked the calculator prices and TA Lärm 6.1 e/f against current pages. BDEW still reports 12.23 ct/kWh for a new gas tariff in an EFH. Heizspiegel 2026 still reports 9.4 ct/kWh oil and 26.2 ct/kWh heat-pump electricity for 2025. Kept the approximate ten kWh per litre as a model assumption. UBA v2.1, table 01, row 41 gives 0.182763 kg direct CO₂ per billed kWh of gas. Used 0.183 for the billed basis. The previous 0.202 applied to the lower heating value. Rows 33 and the UBA electricity report p. 23 support 0.266 and 0.344. Marked the 2025 grid value as estimated.
- Generated three independent entry pages and nine supporting pages from shared evidence, plus a separate presentation desk. Reused the calibrated poses for line views. Added a rear view for the external connection legend. The desk accepts a short review code. On each visit the code stays in the URL and review stamp. It does not identify a person or provide access control.
- Checked the opening layouts on Chromium at 375, 768, 1,280 and 1,440 px. Corrected tablet overlap between the image and the introduction. Switched narrow drawings to one view at a time and kept the dimension labels readable. Full interaction QA follows implementation.

## 14 December 2026 · Interaction and attribution

- Added 37 searchable manual entries, a section plane with stencil hatching, an X-ray view and separately selectable shapes in packed meshes. Matched triangle centroids against their source objects for five merged groups in both LODs. The largest displacement was below 0.013 mm. Checked both rendering back ends on software Chromium.
- Found six clipped isolation crops with the original camera estimates. Projected all selected vertices from both optimized model files onto each inspection plane. All 37 regenerated isolates clear the edge by more than 30 pixels. Nine cut positions and the X-ray plate are also available without GPU access.
- Embedded glTF and XMP notices in two release models and 104 rendered images. Compared all decoded RGBA values with the originals. The pixels matched in every file. Checked idempotence. The release includes a manifest of SHA-256 file hashes. It is an identification aid. It cannot confer ownership or control access.
## 14 December 2026 · Three sites and the local editor

- Linked the process view, diagram, working fluid, dynamic thermal colors, estimated air temperature and state readouts. Tested the four stations and view changes across the three designs at the four widths. The loop pauses when the drawing goes off-screen. Added a mobile play control above the diagrams.
- Rechecked the attribution on 119 released or alternate assets. Removed the obsolete static heat overlay for the compressor. A coded Cycles plate now uses the temperatures from the selected operating point.
- Put the installer, technical profile and new-product intake in separate files. The editor creates a new local copy for each run. It reuses one verified unit. It starts another product with a blank research folder. A second request for the same intake refused to overwrite it.
- Created two fictional installers locally and built all 13 pages for each. Chose Atelier first and changed the middle house to 245 m². Chromium opened Atelier first with that area and a visible review code. Repeating the same installer name kept the old folder. Checked editor widths of 375, 768, 1,280 and 1,440 px.
- An independent visit spotted three missing chooser images after a rebuild. The local process was holding a previous manifest. Verified the current release with SHA-256. Refreshed the local review copy and confirmed all three image responses. Added automatic manifest refresh and a regression test covering changed content, redirects, file scope and cache invalidation.
## 14 December 2026 · Independent review and moving-camera checks

- The independent reviewer tested the live study as three requested personas without seeing project history. See docs/qa/REVIEW.md for the original scores, evidence and follow-up. These scores stay off the public site.
- Reproduced the opaque background with pass isolation. The r187 SMAA path cleared the intermediate background to opaque black. Restored clear alpha on the scene. Removed the closed-cabinet ambient occlusion from already exposed parts in the explorer and limited the shading mix to its valid range.
- Tested the shipped pages in 144 combinations of renderer, theme, viewport and state on Chromium software graphics. Cached the studio reflection map during setup. Measured 40 draws for the closed unit after setup. Rechecked a controlled-offscreen idle interval in each run.
- Projected the decoded moving geometry at 901 positions per LOD. Two transitions initially clipped an almost invisible grille. Shortened the outer panel dissolve and completed the last turn earlier. Repeated the projection, bank order and panel release checks. Minimum remaining border exceeds 23 px in the 1536 × 1080 reference frame.
## 14 December 2026 · Portable presentations

- Added a no-server copy with embedded property tables, thermal masks and fonts. It keeps all three site routes, the code stamp, diagrams, calculator, prepared inspection images and license notices. It leaves out GLB files, renderer, development sources and source maps.
- Opened local files in Firefox and WebKit with HTTP(S) blocked. Firefox flagged the old, unescaped hyphen in the input pattern. Replaced that expression and reran the review. Both engines completed the desk, explosion, drawing, cycle, house, cost and return path at 375 and 1,440 px across all three sites.
- Reused a previously saved variation in the editor. Tested a 16-character name, a long trade and an extended introduction. Shortened the visual header action for long names while keeping the accessible label. Retested the local editor and desktop, tablet and phone headers. Corrected the static first paint of the price inputs to German format and derived them from the same assumptions as the calculation.
## 14 December 2026 · German text and calculations

- Attached 238 distinct numeric fragments to an independent ledger. It distinguishes 113 sourced strings, 68 model statements and 57 pieces of editorial numbering, dates and interface labels. Checked 360 local links and their anchor targets on the 13 generated pages.
- Compared heating cost results for 1,062 configurations and 22,302 annual values. Checked the five sound levels at each of the three placements. Rechecked 36,000 roller angles, 26 projected pins and the four thermal states at each of 108 operating points.
## 14 December 2026 · Keyboard and accessibility

- The first complete keyboard walk exposed two timing and focus issues. Opening the small-screen menu with Enter now sends focus to its first link. IntersectionObserver can deliver several visibility changes together during a fast Tab run. Used the most recent record, then verified the on-screen position at Play.
- Passed 15 keyboard-only runs in Chromium on the three releases from 320 to 1,440 px. Covered the desk, skip link, menu, every major interaction, dialogs, sources and return. The initial 154 axe-core scans found no violations. Added explicit references from steps to their descriptions and from examples to their sound values.
## 14 December 2026 · Slow and restricted connections

- Added early WebGL 2 detection on devices without WebGPU. The single successful context now goes directly to three.js. The no-graphics run loaded no code from the vendor directory and no GLB files, even after selecting isolate.
- Prioritized the dimensioned front view in Prüfstand. Re-encoded three plates from the original render output and rechecked attribution on the 118 assets remaining after removal of the obsolete overlay.
- Repeated all three releases under simulated Fast 3G, no graphics, data saving and WebGL 2 alone. All 12 routes passed. The Fast 3G run on Prüfstand improved from 2.13 to 1.83 seconds to largest paint. This local comparison does not include CPU slowdown.
## 14 December 2026 · Checks on the packaged models

- Found two obsolete 16-screw transform arrays after quantization. Removed them, compared the remaining 325 payloads with the original exports and found them byte-identical.
- Checked all ten KTX2 images through the Khronos Basis validator with warnings treated as errors. The glTF CLI still emits diagnostics for three extensions it cannot inspect. Confirmed each reporting location against the live image and instance references. The public check now opens both release files without private export logs.
## 14 December 2026 · Delivery weight and assembly links

- Compressed the dimensioned front drawing from 83,756 to 35,834 bytes. A 16-color lossless palette on the original line work preserved edges more closely than the former export. Reduced the six web fonts to Western European coverage plus the site's scientific symbols. Checked the characters used in this project.
- Prepared labels at resize and kept space for the tallest caption. A direct jump to a later step revealed a duplicate initial caption. Fixed its initial state and inspected the three designs at 900, 1,280 and 1,440 px. Added a regression check for the desk link directly to the exploded view.
- Rechecked six physics tests, ten KTX textures, orthographic registration, eight rendered combinations of camera, renderer and level of detail, the material comparison, the numeric ledger, the p-h diagram and both disassembly paths. Browser fixtures now intercept requests for individual files without serving the project tree.
## 14 December 2026 · Interaction and site checks

- Added the local `hochwald-qa` skill and the grouped `npm run qa` command. `npm test` covers the build, private project inputs, server, calculations, rights and delivery budgets with Node alone.
- An early fourfold CPU slowdown exposed a 344 ms supply-control interaction. Kept each drawing mounted between temperature changes. Compared all 3,240 thermometer values in 1,296 site, station and operating-point combinations. The first 54-click repeat peaked at 88 ms. A second set included a 240 ms outlier. The local interaction sample cannot establish field INP.
- Fixed path handling in generated source map links for Windows. Prepared a separate four-file cache for the owner kit. It allows the extracted editor to export the portable version without npm packages. The editor and offline versions keep protected credits separate from installer copy.
## 14 December 2026 · Presenting and reading the designs

- Restored the front drawing's original alpha channel and verified transparency in all three projections. The final front drawing uses 35,666 bytes. The presentation desk now has checks for direct entry at the exploded view.
- Recorded 2,060 screenshots at five widths. The first pass of the final layouts reported no clipped text, target or console problems in the tested states. Keyboard visits across 15 combinations included 1,828 Tab steps.
- Gave the thermal scale an explicit image role after an ambiguous text alternative appeared in the accessibility scan. Repeated all 154 scans. No violations were reported. Axe still cannot infer contrast from every background. Measured 948 text runs against 59 rendered backgrounds. The smallest measured contrast was 4.69 to 1. SVG diagrams, focus and unsampled states need separate review.
- Checked all three projections and the marked site in the extracted offline copy. Firefox and WebKit opened the files directly. The managed Chromium profile blocked local navigation so that check used intercepted requests and the same files. No outgoing network traffic was needed.
- Tested the local editor in an unpacked draft kit. Two sets of sites, two offline exports and 15 page visits worked without installed Node packages. The second version retained the first. Added a printable one-page German pitch guide.
## 14 December 2026 · Marked copies

- Rechecked the five-width gallery after the thermal label correction. All 2,060 captures passed again. Confirmed the scale and the two reading levels in the accessible text.
- Inspected the 60 Hz disassembly and diagram in stepped browser captures. All 1,822 adjacent frame pairs were compared by software. Looked at the frames before and after the nine assembly changes, three station changes and additional peaks in the difference trace. Both clips have stable timestamps. The cursor moved at most 1.09 units in its 600-unit chart between frames. This test is independent of real-time performance.
- Created a separate A4 review sheet inside the local editor. The custom name, order, credit and code carry through to print. Printed the original and two saved variations in Chromium, checked the page count, margins, visible credit, order and absence of local links. Verified the combined 30-second cut, six marked screenshots and a separate one-page speaking guide.
## 14 December 2026 · Credits in the original presentation

- Juno chose to keep a public v4 branch and draft review, with copyright notices. The public source and media can be saved. The rights notice distinguishes the original work from facts, third-party material and marks.
- Added Juno's credit to the earlier board gallery, the cover, the last page, the package, all 16 stills and three motion studies. The prior files remain in private working storage and in Git history.
- Matched the decoded stills, compressed video packets and the twelve interior PDF pages against their earlier versions. Checked the new cover and back page, replayed the three films, measured all 1,800 frames again and tested the extracted viewer at six widths.
## 14 December 2026 · Diagram lettering

- Checked smaller drawings separately from the HTML pixel checks. Increased room names, dimensions, reversing valve and axis labels. Moved the scale and caption outside the three sound paths. Allowed for three-digit cost ticks when all prices are high.
- Tested the four mechanism drawings, professional chart, plan and projections across 35 viewport sizes per site. Of 7,578 visible SVG label samples, the smallest was 11.13 CSS px. No tested text boxes overlapped or exceeded the horizontal drawing bounds by more than one pixel. Added this check to the repeatable keyboard and accessibility group.
- Updated the Prüfstand site film after checking the three sound positions. Rechecked the credit on all 7,200 frames of the four 30-second films. The combined film and A4 handout did not change.
## 14 December 2026 · Clean build and file handoff

- Built an archive of committed source at e832212 with Node 20.20.2, without installing packages. The production manifest matched the workspace build with Node 24.22.3. The 13-page build contains 18 website scripts totaling 49,298 bytes gzip, before the separately loaded renderer.
- Repeated the physics, packed geometry, lighting, travel, print and label checks. The clean build passed 2,060 captures, 15 keyboard visits and 154 axe scans. Compared the desktop and phone reading order for each design with the prior version. Only the local port changed. Tested all 13 pages at five widths with scripts off for horizontal overflow, a single main heading, rights metadata and external requests. Interactions require JavaScript.
- Unpacked all five delivery archives into new folders, including a name with spaces and an umlaut. Matched the films, printed sheet, rights text and manifests. The 348-file owner kit reproduced the production and 153-file portable copies with Node 20. Tested 15 page visits, two independent installer versions, two exports and three printed sheets. Both projects survived the second save.
- Firefox 153 and WebKit 26.5 passed on the clean build and opened the extracted files directly with web requests blocked. Managed Chromium blocked file navigation, so its offline test used the same bytes served by request interception. The Windows launchers were inspected only.
- Retained the final checksums for ten local deliveries in docs/qa/handoff.sha256. The public branch includes the combined P01 film and six screenshots. Additional local deliveries stay in ignored storage.
## 14 December 2026 · Release measurements

- Saved 18 fresh Lighthouse reports for the final website. The middle mobile LCP runs were 1,731, 1,880 and 1,958 ms for Wärmebild, Prüfstand and Atelier. Performance was 100, 99 and 99 on mobile, and 100 on desktop. Accessibility, best practices and SEO each scored 100 in the selected runs. These tests use local HTTP with gzip and a simulated device.
- Tested the three editions with graphics disabled, under simulated Fast 3G, using data saving, and with WebGL 2 alone. All 12 visits completed without reported errors. Confirmed no early graphics engine or GLB transfer.
- Reached 58.08 to 59.15 animation callbacks per second on desktop using the automatic stills path. No task exceeded 50 ms in those three scrolls. Under fourfold CPU slowdown the range was 54.59 to 57.55 with eleven tasks above 50 ms. Forcing software WebGL 2 on the same slowdown produced 0.55 rendered frames per second. The cloud host has no hardware GPU.
- The location control took up to 232 ms during the mobile scroll visit and the consultation button up to 208 ms on desktop. Repeated supply-temperature changes had a median of 32 ms on each site under slowdown and one 296 ms value on Atelier. A previous run on Wärmebild reached 440 ms. These are local events. Field INP remains unknown.
- Compared the fresh gallery with the previous pass. Reviewed the changed states in two contact sheets and inspected selected short-screen drawings. Complete desktop and phone accessibility snapshots for all three sites matched after normalizing the port.
## 14 December 2026 · Draft review

- Entered the house chapter directly in 18 fresh presenter visits under fourfold CPU slowdown. Confirmed distance and sound level on 216 location changes, credit and dismissal on 36 consultation dialogs and the active choice on 54 temperature changes. The two temperature outliers took 384 and 424 ms. Checked event types separately on Wärmebild at both widths. A dismissal can send a separate key release to the header button.
- Prepared the draft review and measurements with the scope of the evidence, performance exceptions, independently raised issues, rights, review film and submission pack. Kept the Pages workflow unchanged. Juno authorized the public v4 branch and one draft pull request into the presentation branch. Merge, deployment and submission remain separate decisions.

## 14 December 2026 · Free website demo

- Started from the published presentation at `21e777b`. The German landing page now calls the work a free website demo with no registration. “Demo starten” jumps straight to the disassembly. The consultation still sends nothing.
- Reused the original Atelier daylight render, local typefaces and the existing calibrated thermal view. The new 1200 × 630 link image is a screenshot of this entrance with Juno’s credit. The thermal view is optional. Removed decorative waves, glow and dial markings. Changed the default palette to ivory, charcoal and copper. Kept the other two designs and the Pages workflow unchanged.
- `npm test` passed the 13-page build, three workshop checks, 1,062 calculation cases and the bundle checks. Core scripts weigh 49,250 bytes gzipped.
- Verified the entrance, thermal switch and jump in local Chromium with reduced motion and WebGL disabled at 320, 375, 768, 940, 1280 and 1440 px. Also tested normal motion with emulated touch at 375 and 768 px and keyboard activation at 1280 and 1440 px. No script or HTTP errors appeared in these runs.
- The default edition passed keyboard navigation at five widths. The axe run reported zero violations in 50 checks. The legibility sample flagged none of 285 text runs in 18 views. No new Lighthouse, physical phone or hardware GPU measurements. The published URL will change only after Juno merges and Pages completes.
