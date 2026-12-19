# Sharmila's day — Lavender & Blush Keepsake Design System

## Intent
A single-theme, intimate birthday album in soft lavender, porcelain blush, and antique champagne gold. Neutral porcelain surfaces keep all photographs, heartfelt notes, and Nandhuuuu the companion crisp and in the foreground without visual clutter.

## Palette Tokens (`app/globals.css`)
- `--ks-canvas`: `#fcf8fb` (porcelain blush-lavender base)
- `--ks-surface`: `#ffffff` (clean petal white cards and frames)
- `--ks-tint`: `#f4ecf9` (soft mist lavender section wash)
- `--ks-blush`: `#fceef3` (warm blush-rose secondary wash)
- `--ks-line`: `#e5d3eb` (orchid hairline border)
- `--ks-ink`: `#2a1e2e` (deep velvet plum text)
- `--ks-muted`: `#63506b` (muted plum secondary text)
- `--ks-accent`: `#8b3d6f` (orchid-berry interactive accent)
- `--ks-deep`: `#26182c` (twilight plum for lightbox and candle wish stage)

All text/surface contrast pairs exceed the 4.5:1 WCAG AA floor (`tests/keepsakePalette.test.mjs`).

## Performance & Motion
- Pure CSS GPU-composited ambient sparkles and gentle bloom float (`transform` and `opacity` only), respecting `prefers-reduced-motion`.
- True natural-aspect masonry photo grids (`content-visibility: auto`) displaying all 20 local photographs plus dynamic Supabase memories without cropping or hidden slices.
- Single cohesive theme across all pages (`/` home, `/unlock`, `/memories`, `/letter`, `/surprise`, `/blog`) with persistent 5-outfit mascot wardrobe (`Classic`, `Lavender`, `Cherry`, `Marigold`, `Velvet`).
