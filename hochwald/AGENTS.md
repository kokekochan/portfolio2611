# HOCHWALD v4

Juno Henseler's German work sample is an independent study of a fictional installer, Hochwald Wärmetechnik. It plans and installs equipment. The outdoor unit is a reconstruction of the VWL 75/8.1 A 230V. Use factual German, address readers as Sie and distinguish calculated values from measurements. Do not claim market rank or invent clients, prices, awards or scores. Keep sourced cost assumptions and the demo-only contact path.

## Scope and approvals

- Work inside `hochwald/` on `codex/hochwald-v4`, based on `origin/codex/hochwald-presentation`. Keep small, readable commits. Preserve originals. Do not edit the deployment workflow without Juno's approval.
- Never push to main or the presentation branch. Both deploy the whole portfolio. No force pushes, merges, branch deletions, purchases or sign-ups. Only the v4 branch may be pushed with authorization.
- Stop after three boards for Juno's art direction choice (Gate A). Before that decision, do not implement the production page. After implementation and QA, prepare a single draft PR into the presentation branch for Juno to approve (Gate B). Juno merges. Keep a log in docs/LOG.md.
- Ask about unresolved rights, missing facts needed for public claims, or expanded scope. Keep progressing on independent work. Report actual tests and any limits.

## Evidence and assets

- Use names only in plain text to identify the reference. No logo, wordmark, type plate or badges on the unit. No AI-generated images of the product. No real-person likenesses. Model the hardware from dimensions and clearly flag estimates. Keep private reference files in `_quellen/`, raw recordings, Blender files and large intermediates in `_work/`. Never commit or distribute those directories or manufacturer imagery. Use only free, licensed assets. Document every source.
- Footer and sources notice for the production site: “Unabhängige Konzeptstudie. Keine Verbindung zu Vaillant. Vaillant und aroTHERM sind Marken ihrer jeweiligen Inhaber.”
- Use manual 8000041775_04 for names, dimensions and removal sequence. Check CoolProp R290 oracles within 1% and both COP ratings within 10%. Label figures “Modell, keine Messung”. Publish model parameters. No old product family or alternate hero in the v4 release.

## Build and verification

Run `npm run build` inside `hochwald/`. The static output is `dist/`. Preserve build guards. Keep plain HTML/CSS/ES modules, local fonts, no tracking, no third-party requests. Keep one stable H1, native scrolling, accessible text equivalents, pause, keyboard control, reduced motion and a no-WebGL path.

- Critical mobile transfer ≤600 KB. Core JS ≤60 KB gzip excluding three.js. Load the renderer after LCP. One GPU context. Stop idle loops.
- Desktop/mobile respectively: 350k/120k triangles, 120/60 draws, 2048/1024 px textures and 5/2.5 MB. Aim for 60 fps, no scroll tasks over 50 ms.
- Mobile LCP ≤2 s, CLS ≤0.02, INP ≤200 ms. Lighthouse performance ≥90 mobile and ≥95 desktop. Accessibility, best practices and SEO target 100. WCAG 2.2 AA.
- Check every state at 375, 768, 1280 and 1440 px, normal and reduced motion, keyboard and fallback paths, network budgets and source accuracy. Keep final QA distinct from baseline results. Never imply physical phone or hardware GPU testing without evidence.
