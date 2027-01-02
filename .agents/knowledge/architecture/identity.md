---
title: The mark, the palette and the shape of the site
last-verified: 2026-12-30
sources:
  - site/.vitepress/theme/style.css
  - site/.vitepress/theme/composables/mark.mjs
  - site/.vitepress/theme/components/
  - site/scripts/social-image.mjs
  - site/scripts/verify-site.mjs
status: current
---

# The mark, the palette and the shape of the site

Until 2026-12-30 the mark, the colors, the cards and the badges of
the site did not tell aildb from other programs. It has its own
since then, and aildb-desktop is to have the same.

## Decisions

- 2026-12-30 — The mark is a sheet with two records, the nearest of
  them lit, over a second sheet: what a search finds, in a file. It
  keeps the isometric layers of the mark before it. At 20 points and
  less it has the lit record alone, larger, since the other is lost
  there. Its points are in `mark.mjs`, and the icon, the marks of
  the bar and the picture of a link are written from them.
- 2026-12-30 — The palette is burnt amber on warm neutrals that lean
  to green. The names of its colors are those of `src/theme.rs` of
  aildb-desktop. A test holds that a text has 4.5 to 1 on what is
  under it; `text-muted` has not on `surface-hover`, where a text is
  `text-secondary`.
- 2026-12-30 — Fira Sans and Fira Mono, from the packages
  `@fontsource`. The pictures of the window are drawn in the first,
  though the window itself takes the font of the system. They are
  served from the site, so that a page asks no other one for them,
  in the weights 400 and 500.
- 2026-12-30 — What is set apart is set apart by a line, not by a
  card with a shadow, and a corner has 4 px at most. Nothing is
  written in a badge: a version, a platform or a state is text.
- 2026-12-30 — The first page begins at the left with the mark
  opened, a layer for each thing the file holds; the figures and the
  downloads are tables. A row of the downloads is a block of lines
  where the block is narrow, by its own width, since it is in the
  first page and in a column of the documentation.
- **One width** (2026-12-30): the bar, the first page and the
  documentation end at the same two lines, 1520 px apart at most with
  32 px inside each, `--vp-layout-max-width`. The first page had 1200 px
  of content under a bar of 1376, and a page of the documentation the
  688 of VitePress; at a window of 1920 they have 1456 and 856. Wider
  was rejected: a line of text is then too long to be read.
- **The picture of the window is beside its text** (2026-12-30), in
  the two columns of the other sections. As wide as the page it was
  946 px high in a window of 1920, more than is seen of a page at
  once; it is 1038 by 675 there.

## Rejected

- Two other palettes of the same warmth, copper and red clay, and
  three other marks of the same layers: closed in one outline, with
  a folded corner, and as the letter a.
- The fonts asked of Google: every visit would be told to it.

## Not checked

- The pages were seen in Chrome alone, on 2026-12-30.
- The pictures of the window are those that `make shots` of
  aildb-desktop wrote, as PNG, at `035ec56`, the merge that is released
  as 0.3.2, on 2027-01-01; the four of the installer after its first
  step are as they were at 0.3.0. A change of the window asks for them
  again.
