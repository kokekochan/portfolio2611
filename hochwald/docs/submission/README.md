# Hochwald Wärmetechnik

**Draft for Juno's review. No entry has been submitted or paid for.**

## Short description

How does a heat pump warm a house on a cold day? Follow the refrigerant from the outdoor coil to the heating water. Open the cabinet, turn the compressor and compare three positions outside the same house.

## Project description

A small orange circle moves across an outdoor unit. Inside the circle, the casing gives way to a model of the temperatures in the pipes. A visitor can take the casing apart in the order shown in the installation manual and inspect 37 named parts.

The next scene follows the refrigerant. Move the compressor by hand and a dot travels across the pressure–enthalpy chart. Change the outdoor temperature or the water supply and the chart, temperatures and heat balance change together. Readers can switch between plain German and the engineering view.

Hochwald is a fictional installer. The study ends at a timber house, where the visitor moves the equipment and compares estimated sound at a bedroom window. Three visual approaches share the same data. The thermal view leads, the technical drawing explains the dimensions and the daylight study shows the materials.

## Credits and disclosure

- **Concept and art direction** by Juno Henseler (Karaya). Independent portfolio work.
- **Implementation** with AI agents in OpenAI Codex under Juno Henseler's direction, including procedural geometry, rendering scripts, text, interface code and test tooling. The product views were built from modeled geometry.
- **Reference equipment** is the Vaillant aroTHERM plus VWL 75/8.1 A 230V. Geometry follows documented dimensions. Undimensioned internals are estimates. The thermal views are calculations. The installation and maintenance manual 8000041775_04 provides the reference terms and cover order.
- **Lighting** uses Studio Small 09 by Sergej Majboroda via Poly Haven, CC0.
- **Type** uses local subsets of Onest, Bricolage Grotesque, IBM Plex Sans, Source Code Pro and Source Serif 4, SIL Open Font License 1.1.

## Technology

| Area | Tools |
|---|---|
| Modeling and lighting | Blender 5.3.1, Python, Cycles, Open Image Denoise, AgX |
| Interactive 3D | three.js 0.187.0, WebGPU, WebGL 2, glTF 2.0, glTF Transform, meshopt, KTX2, Basis Universal |
| Interface | HTML, CSS, ES modules, SVG, Canvas, local WOFF2, static Node.js build |
| Model | CoolProp 8.1.0, R290, HEOS, 108 operating points, synchronized pressure–enthalpy plot |
| Verification and film | Playwright, Chromium, Firefox, WebKit, axe-core, Lighthouse, FFmpeg and H.264 |

## Six frames

| File | Caption |
|---|---|
| [01](01-waermebild.jpg) | The thermal lens reveals the hot gas line. |
| [02](02-zerlegung.jpg) | Five covers separate to expose the air path and compressor group. |
| [03](03-verdichten.jpg) | The rolling piston and the R290 pressure–enthalpy diagram share a timeline. |
| [04](04-pruefstand.jpg) | The front and right elevations show the housing and mounting rails. |
| [05](05-atelier.jpg) | Light across the folded sheet metal reveals the surface finish. |
| [06](06-standort.jpg) | A change of position affects the sound estimate at the bedroom. |

[30-second review film](Hochwald-P01.mp4) · 1,440 × 900 · H.264 · 60 frames per second · silent. The edit uses browser screenshots, software-rendered 3D and time-stepped interaction captures. The sequence opens with Wärmebild, moves to Prüfstand at 16 seconds and closes with Atelier from 22 seconds. The film does not measure real-time performance.

The screenshots and film include the P01 review credit. Choose a URL only after approval and deployment. Before entering, check the current entry rules, disclosure requirements, file limits, fee and usage terms. The author decides whether to submit.

© 2026 Juno Henseler. All rights reserved for protected contributions. Third-party rights remain in effect.

Unabhängige Konzeptstudie. Keine Verbindung zu Vaillant. Vaillant und aroTHERM sind Marken ihrer jeweiligen Inhaber.
