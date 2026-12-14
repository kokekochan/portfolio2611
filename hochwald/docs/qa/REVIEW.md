# Independent review

14 December 2026. A separate reviewer saw the local build and only the mission, benchmark and completion sections of the brief. The reviewer used headless Chromium at 1440 × 900, 1366 × 768, 390 × 844 and 320 × 568. It tested reduced motion and WebGL 2 with SwiftShader. These are simulated roles and pre-fix opinions. No professional, standards body or jury has endorsed the work.

| Lens | Initial score | Detail |
|---|---:|---|
| Heizungsbauer-Meister | 8.5 | Technical explanation, sources and model limits were persuasive. |
| Awwwards juror | 8.3 | Design 8.4, usability 7.7, creativity 8.8, content 8.7. |
| Senior front-end developer | 8.2 | Semantics and SEO 8.5, animation 7.5, accessibility 7.9, performance 8.4, responsive layout 8.1, markup and metadata 8.5. |

## Findings and follow-up

- The desk's three thumbnails failed on an outdated local server. Restored a consistent preview and confirmed the reviewer saw all three. New releases now invalidate the local gzip cache with their manifests.
- The model had a black rectangle behind it. Dark drawing leaders disappeared over that area. The SMAA preparation pass reset the clear alpha. Restored transparent clearing on the model pass. Checked the canvas corner in both rendering back ends on each design. Fixed dark internal inspection by using open-cabinet shading for selections with panels removed. Moved environment prefiltering to setup.
- A mid-process value above outdoor temperature appeared beside an explanation of the outlet. The sentence now identifies the outlet explicitly. The independent visit checked the displayed pressure, enthalpy, COP and balance relationships for all 108 operating points. The maximum difference between COP from rounded enthalpies and the displayed COP was 0.00621. The solver has separate oracle tests.
- Compressor leaders crossed the eccentric and roller labels. The inlet crossed the return-water label. Moved the elbows and shortened the connections. Adjusted lettering for smaller displays.
- At 320 × 568 a tap could leave the machine or the mechanism above the viewport. Placed short-screen controls directly below the machine and moved the caption after them. A deliberate station selection can bring the diagram back into view. Native scroll events never drive a forced scroll. Retested the short view and both reading levels. A tablet rule had allowed a technical chart into the simple view. Fixed it.
- The isolated stills on the Atelier landing were judged less explanatory than the diagram. Kept its photographic opening and the explicit **Schnitt** option. Play switches to an animated diagram. The presenter can enter directly at the compressor.

Scores were recorded once. Subsequent checks verify specific fixes. The review did not certify source facts, geometry, performance on physical devices or WCAG compliance.
