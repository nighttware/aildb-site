# AGENTS.md

This file provides guidance to AI coding agents when working with code in this repository.

## What this is

aildb-site is the website of aildb (https://github.com/nighttware/aildb), a local, file-based vector database in one portable file, and of its desktop client, aildb-desktop (https://github.com/nighttware/aildb-desktop): the page that presents them, the downloads of the installers and the documentation for a person who uses them, in English, Portuguese and Spanish. It is a static site, served at https://aildb.org.

Nothing of the engine or of the window is written here. What a page says of a command, a file or a figure is what the documents of those two repositories say, and a change there that a page describes is a change here.

## State

The repository was begun on 2026-12-14 with its rules alone, the first commit of `main`. It is https://github.com/nighttware/aildb-site, of the organization nighttware, to which it was transferred that day with aildb and aildb-desktop; it was created as `CristianosLeite/aildb-site`, an address that GitHub still redirects. The site was written in a work tree of aildb-desktop, as its directory `site/`, where it was committed nowhere, and was moved here on 2026-12-14; it was served from a directory of an address there, `/aildb-desktop/`, and is served from the root of its own here. It is served at https://aildb.org since 2026-12-14, by nginx on a server that has other sites, with a certificate of Let's Encrypt for `aildb.org` and `www.aildb.org`; the workflow `deploy` publishes `main` there, and to merge is the owner's. `docs/TODO.md` has what is left and `docs/BACKLOG.md` what is done. What was chosen by the agent waits for review: `.agents/knowledge/status/open-items.md` lists it.

The document the code follows, changed in the commit that changes what it describes:

- `docs/deploy.md`: the publication: the workflow `deploy` and what it compares, the two secrets, what is of the site on the server (its user, its root, its file of nginx, its certificate), what was checked.

How it is built and tested:

- `make` is `npm ci` and `npm run docs:build` in `site/`, which writes the site into `site/.vitepress/dist`. It needs Node, and the network for the packages; it was run with Node 24.
- `make test` is `npm ci`, `npm test` and `npm run docs:build`: the tests of `site/scripts/`, which `node --test` runs, and a build of every page, which fails for a link to a page that is not there.
- `make dev` serves the site on the machine as it is edited.
- `.github/workflows/test.yml` runs `make test` for a pull request to `main`. `.github/workflows/deploy.yml` runs it for a push to `main` and then writes `site/.vitepress/dist` into the root of the site on the server by rsync, with the secrets `DEPLOY_SSH_KEY` and `DEPLOY_KNOWN_HOSTS`.

Where things are:

- `site/` is the site, of VitePress: `index.md`, `pt/index.md` and `es/index.md` are the first page in each language, and `docs/`, `pt/docs/` and `es/docs/` the documentation, the same files in each.
- `site/.vitepress/config.mts` is the configuration: the address the site is served from, the languages, the menus and the script that takes a first visit to the language of its browser. `site/.vitepress/seo.mjs` is what each page says to a search engine in its head: its canonical address, the same page in the other languages, what a link to it is drawn with and, the first page, what the program is; the configuration asks it for every page and has VitePress write `sitemap.xml`, with the time of the last commit of each page.
- `site/.vitepress/theme/` draws what VitePress has not: `components/` (the first page, the downloads, the pictures of the window), `i18n/` (the texts of those in each language: `architecture.mjs` those of the page on the architecture, `ui.ts` the others) and `composables/` (the releases of aildb-desktop and those of aildb, asked of GitHub by the browser, each with the list that is shown when it does not answer, and the version of the engine that each release of the desktop installs; `search-model.mjs`, the search that the page on the architecture draws).
- `site/.vitepress/theme/shots/` is the pictures of the window and of the installer, in WebP without loss. They are files of the theme, which `composables/shots.ts` gives the address of, so that the build names each with the hash of its bytes in `/assets/`: a picture that is drawn again has another address, and a browser does not show the one it kept. A page still writes one as `/images/shots/NAME.webp`, and a name that is not there fails the build.
- `site/public/` is what is served as it is, under the name it has: the icon and the mark in each palette, the licence of the fonts, `robots.txt`, which names the list of the pages, and `images/social.png`, the picture a link to the site is shown with. The icon, the marks and that picture are written by `node site/scripts/social-image.mjs`, with a Chrome of the machine, from the mark, which is drawn in `site/.vitepress/theme/composables/mark.mjs`, and the palette of `style.css`.
- `site/scripts/verify-site.mjs` is the tests, and `site/scripts/release-fixture.json` the version of the engine and that of the desktop that the pages are written for: a release changes it and the pages in one commit.

## Site

- The packages are those of `site/package-lock.json`, which is committed, and are installed by `npm ci`.
- A page of the documentation is in the three languages, under the same name: a page is added, renamed or taken away in all of them in one commit.
- A link to a page of the site is written from its root (`/docs/...`), and a component gives one to `withBase`.
- A page of the documentation begins with front matter that has its `title` and its `description`, in its language: what a search engine shows of it. A title is 20 to 65 characters and a description 110 to 170, and no two pages of a language have the same.
- A page says what the programs do, and not since which version: no `(aildb 0.4.0)` beside an option and no `Since 0.2.0`. A version is written only where it is a part of a name that is typed or fetched: the file of a release, a tag, an image.
- A page has no date of a measurement or of a test: it says the command, the revision and the machine, or the document the figure is from.
- A sentence of a page says a fact or a step: none repeats its heading, its picture or another sentence. The decisions are in `.agents/knowledge/architecture/writing.md`.
- A color is one of the palette, a variable `--aildb-*` of `style.css`, and a corner has 4 px at most: no badge and no pill. The decisions are in `.agents/knowledge/architecture/identity.md`.
- Every test is in `site/scripts/`. No test asks the network: what the site asks of GitHub is given to the test as a value.

## Rules

The rules for commits, pull requests and written text are those of the repository of aildb; when one of them changes there, it changes here too.

- All repository text is in English: documentation, code comments, commit messages, test names, messages of the tools and the knowledge base. This holds even when the conversation is in another language. The pages of the site in Portuguese and in Spanish, and the texts of its interface in those languages, are what the site publishes and are written in their language.
- A commit message is `type: subject` (`feat`, `fix`, `test` or `docs`, no scope, lower case, no full stop) and a prose body wrapped at about 70 columns: the problem, what changed and why, how it was verified. One backlog item or fix is one commit, with its tests and documentation.
- Work goes to `main` through a pull request: a branch is checked out from `main` and named for what it does, its commits follow the rules above, it is pushed, and a pull request to `main` is opened whose title is in the form of a commit subject and whose description says what the branch changes and how it was verified. Nothing is committed on `main` and nothing is pushed to it. The owner merges, with a merge commit that keeps the commits of the branch. While the repository has no remote, a branch waits where it is, and the next one stands on it.
- Commit messages and pull request descriptions carry no trailers or attribution lines: no `Co-Authored-By`, no `Signed-off-by`, no "Generated with" footer. This holds even when the tool in use suggests one.
- Nothing that is committed tells the conversation it came from: no "the user said", "the user asked" or "the user decided", no quotation of a message, in a commit message, a pull request, a document, a comment or a page of the knowledge base. A text says what is so, why, and since when; a choice that is still to be reviewed is said to wait for review.
- A figure in a page or a document is one that a command of this repository, of aildb or of aildb-desktop printed, copied from the document of that repository that has it; say where it is from. Do not edit a figure by hand or carry one over from a run that was not made.
- A requirement is met when a test shows it.
- A document is changed in the commit that changes what it describes.
- Nothing is changed on the server but what is of this site: its root, its file of nginx, its certificate and its user. A change there is made after a copy of what it touches, tested with `nginx -t`, applied by a reload, and written in `docs/deploy.md`.
- No secret is committed: no key, no password and no token, in a file, a workflow or a document. A workflow takes one from the secrets of the repository, by its name.

## Knowledge base

`.agents/knowledge/INDEX.md` lists the pages: `architecture/` for decisions and their reasons, `testing/` for how things are checked and what goes unchecked, `status/open-items.md` for pending decisions (the work itself is in `docs/TODO.md`). A page starts with front matter (`title`, `last-verified`, `sources`, `status`), then a summary and the decisions, each with its date and its reason, and what was rejected and why; who took it is not written. Write a page when a decision is taken or something non-obvious is learned, add its line to the index, and tick or add open items in the same change.
