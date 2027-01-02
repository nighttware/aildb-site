---
title: The page on the architecture of aildb
last-verified: 2027-01-01
sources:
  - site/docs/advanced/architecture.md
  - site/.vitepress/theme/components/ArchitectureMap.vue
  - site/.vitepress/theme/components/FileBlocks.vue
  - site/.vitepress/theme/components/SearchSteps.vue
  - site/.vitepress/theme/composables/search-model.mjs
  - site/.vitepress/theme/i18n/architecture.mjs
status: current
---

# The page on the architecture of aildb

`docs/advanced/architecture` has the components of the engine, the
blocks of a file and a search, each with a diagram that is pressed.
It was written from a prototype of one page of HTML.

## Decisions

- **The search is computed, not drawn** (2027-01-01).
  `search-model.mjs` has an index of 196 points and searches it by the
  rules of `docs/format.md` of aildb: the bound of a group by its
  radius, the bounds of the integers, the table of `--recall` and its
  steps. The prototype had scores and bounds written by hand, in which
  a group was left out by a bound that nothing had been read for. Now
  the question can be moved, and a test compares the exact search with
  a reading of every record. A change of those rules in aildb is a
  change here.
- **The measure is `l2` in two dimensions** (2027-01-01). The k-th
  record is then a circle around the question, and what is seen is
  what is computed. With `cosine` the picture would be of something
  else than the rule. The page says so beside the picture.
- **It plays by itself, with the edges of the question** (2027-01-01).
  It begins when it is on the screen and goes round in some nine
  seconds, over four questions, in five steps of one short sentence.
  The edges go from the question to the groups and then to the records
  that are read. Rejected: seven steps with a paragraph each and a
  button to begin, which a reader passes by. It can be paused, since
  what moves for more than five seconds has to be, and it stays at the
  result for who asks the system for less motion.
- **The counts of the picture are of its points** (2027-01-01), and
  the page gives no time and no share of the engine there: those are
  on the page of performance.
- **The components are buttons in rows, not a drawing with arrows**
  (2027-01-01): the order of a run is a number in each. A drawing of
  860 points is not read on a telephone.
- **What a diagram says is also in the text of the page** where a
  reader needs it: the search of the site and a search engine read the
  page, and not what a button shows.

## Changed from the prototype

The format has two versions; a new file is written beside the index as
`.aildb-new.<process>.<number>` and not as `.tmp`; the command line has
`restore` and `index -r`; no badge and no pill ([the
shape](identity.md)).

## Not checked

- The pages were seen in Chrome alone, at 1440 and at 390 px.
- No test presses the diagrams in a browser.
