# Sharmila's day — Keepsake design system

## Intent
An intimate editorial photo album, not a SaaS dashboard. Let the photographs, letter and birthday ritual carry the emotion. Retain personal copy and assets. Avoid gratuitous gradients, glass, glowing buttons, generic card grids and crowded navigation.

## Creative directions
Four directions share content and interaction patterns:
- Cherry (default): warm white, vivid cherry red, near-black ink; inspired by bold fashion editorial layouts.
- Marigold: cream, pale candlelight yellow and dark caramel text; soft celebration rather than heavy mustard.
- Lavender (internal ID amethyst): airy lilac, pale lavender signature panels and a readable violet accent.
- Velvet: near-black plum, coral blush and warm ivory; cinematic dark mode.

Keep the canvas neutral and let photography stand out. Use richer signature panels for Cherry and Velvet and soft signature panels for Marigold and Lavender. Keep action contrast strong. The dark theme uses genuinely dark neutral surfaces, not a desaturated blue wash. All 68 semantic text pairs are checked for a 4.5:1 minimum; full rendered contrast remains a separate check.

## System
Semantic CSS colors in app/keepsake-design.css; shared 1240px rail, fluid 18–48px gutters, section rhythm, 6px control corners and responsive grids. Bodoni Moda for editorial headings, Nunito Sans for controls and body. Native theme select, visible keyboard focus, 44px navigation targets, reduced motion, and no theme flash through server-rendered preference cookie. Keep meaningful letter, mascot and candle motion. No new dependencies or environment variables.

## References and method
- Google Labs, Creative Exploration with Stitch (Dec 2026): https://labs.google/code/experiments/stitch-creative-exploration — separate creative exploration from reliable implementation.
- Rethinking the UI of GenUI: A Tale of Two Designs: https://arxiv.org/abs/2606.13843 — breadth-first exploration before polish.
- Google Research, Generative UI: LLMs are Effective UI Generators: https://research.google/blog/generative-ui-a-rich-custom-visual-interactive-user-experience-for-any-prompt/ — contextual interactive experiences.
- Unslop: https://github.com/heydamir/unslop — deliberate hierarchy, spacing and visual restraint.
- Impeccable: https://github.com/pbakaus/impeccable — differentiate expressive experience surfaces from reading and operating surfaces; inspect layout and accessibility.
These principles were applied through source review, not execution of external skill CLIs or Stitch.

## Acceptance checklist
Review unlock, home, memory empty/populated/upload, letter stages, cake/wish dialog, journal login/feed/article and author desk in every theme at 320, 390, 768, 1024 and 1440px. Check keyboard, zoom, long titles, reduced motion, theme persistence on reload and focus. Palette tests do not replace rendered contrast checks. Preserve existing backend, data and assets. 

## Component and experience revision
Theme selection uses visible swatches and names, including before unlock. The header consolidates music and appearance rather than floating controls across content. Homepage opens with four clear chapter destinations and a progressively disclosed photo album. Memory room supports search, sort, shuffle, upload progress, separate error and empty states, retry, and next/previous photograph navigation. Letter supports a staged ritual and a direct-reading option. Cake shows explicit progress and an enabled wish action only on completion. Journal supports sorting, result counts and retry; author desk has section navigation and article pages offer contextual onward links. Native modal dialogs provide focus containment, Escape and return focus. Verify interactions with real preview data, mobile keyboards, zoom and keyboard-only navigation; no rendered audit was performed during this commit.


## Companion wardrobe
Five independently selectable outfits: original Classic and four owner-approved reference-photo-based illustrations. A native modal offers actual outfit previews, selected state, keyboard focus and a Done action. The existing action menu also opens it, and roaming pauses while the wardrobe is open. Classic sprites and frame metadata remain untouched. The new art is standing cutouts with procedural state transforms rather than generated limb-frame sheets; do not describe it as identical articulated animation. Tests cover asset hashes, state bounds and reduced motion; runtime interaction validation remains required.
