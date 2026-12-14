---
name: hochwald-qa
description: Check the Hochwald heat pump sites, model, physical data, accessibility, motion, performance and private presentation copies before a review.
---

# Hochwald release checks

Work in `hochwald/`. Read `AGENTS.md`, `tools/qa/README.md` and the current product profile. Keep the private reference material, local projects, screenshots and uncompressed frames out of Git. Only operate the loopback builds.

1. Check the dependencies in the QA guide. Run **`npm run qa`**. It starts and closes its own local server. A full pass can take a long time on software graphics. Keep the machine free during performance measurement. Use `npm test` for the small dependency-free check between edits.
2. Review warnings, skipped checks and `docs/qa/budget.json`. Compare the report and SHA-256 list with the current output. Check the actual manual edition, drawing registrations, estimates, text ledger and model assumptions. A ledger entry does not validate its source.
3. Inspect the contact sheets in `_work/qa/review/`, the original screenshots, accessibility snapshots and the WebGPU and WebGL 2 screenshots. Check the five widths and the short mobile controls. Inspect the recorded transitions and the frame differences in `_work/qa/motion/`. Check the German explanations in both reading levels. Follow the manual checklist in the QA guide.
4. Record any independent review that was requested and available. Keep reviewer scores separate from the measurements. Fix problems and rerun affected groups. Rerun `report` after the last build.
5. Update `docs/LOG.md` and `docs/HANDOFF.md`. Distinguish scripted checks, visual inspection, skipped checks and real hardware. Report every missed target. Stop for the owner's review before release. This check grants no authority to publish, merge, upload or deploy.
