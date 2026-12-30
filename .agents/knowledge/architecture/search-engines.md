---
title: What a search engine is told of the site
last-verified: 2026-12-20
sources:
  - site/.vitepress/seo.mjs
  - site/.vitepress/config.mts
  - site/scripts/verify-site.mjs
status: current
---

Every page says in its head where it is, which pages are the same in
the other languages and what a link to it is shown with, and the
build writes the list of the pages. The choices wait for review.

## Decisions

- 2026-12-20 — The head of a page is made by one function,
  `seoHead` of `site/.vitepress/seo.mjs`, which the hook
  `transformHead` of the configuration calls for every page. It is
  apart from the configuration so that a test calls it with the path
  of a page and reads what it gives.
- 2026-12-20 — The canonical address of a page is
  `https://aildb.org` and its path without `.html`, as the site
  links to it (`cleanUrls`). The server answers the path with
  `.html` too, and the canonical address says which of the two is
  the page.
- 2026-12-20 — The three languages are `en`, `pt-BR` and `es` for
  `hreflang`, and English is `x-default`. The first page takes a
  first visit to the language of its browser by a script; a search
  engine that runs no script, or asks in English, reads the English
  page at `/`, and finds the other two by their `hreflang`.
- 2026-12-20 — A title and a description are in the front matter of
  each page of the documentation, written for the page, since the
  first heading of a page (`Installation`, `Quick Start`) says too
  little alone in a list of results. The heading of the page and
  the text of the menu stay as they were. A test holds their
  lengths and that no two pages of a language share one.
- 2026-12-20 — One picture for every link, `images/social.png`, of
  1200 by 630. It is committed, and is drawn by hand when the mark
  or the palette changes: the build needs no browser. Since
  2026-12-30 it is the mark opened beside the name, drawn by
  `site/scripts/social-image.mjs` with a Chrome of the machine, in
  the fonts of the site ([identity](identity.md)); until then it was
  a part of the picture of the Search view.
- 2026-12-20 — The first page of each language has an object of
  JSON-LD of the type `SoftwareApplication`. It names no version, so
  that a release changes nothing of it.

## Rejected

- A time of the last change for each address of `sitemap.xml`
  (`lastUpdated`): it is read from the history of git, and the
  workflow that publishes checks out one commit.
- A picture for each page: the pages of the documentation have none
  that says what the page is, and one drawn for each would be
  forty-eight files to keep.

## Not checked

- No search engine was asked to read the site, and no validator of
  structured data or of a card was given a page: the head was read
  in the files that the build wrote, on 2026-12-20.
- The address with `.html` and the address without it were not both
  asked of the server.
