# Sharmila's day — Keepsake design system

## Intent
An intimate editorial photo album, not a SaaS dashboard. Let the photographs, letter and birthday ritual carry the emotion. Retain personal copy and assets. Avoid gratuitous gradients, glass, glowing buttons, generic card grids and crowded navigation.

## Creative directions
Four directions share content and interaction patterns:
- Rose: romantic ivory, soft rose and berry.
- Botanical: linen, muted fern and evergreen.
- Heirloom: parchment, terracotta and warm brass.
- Midnight: ink blue, champagne and ivory.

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
