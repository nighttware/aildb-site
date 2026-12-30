# TODO

What is left to do. What is done is in [BACKLOG.md](BACKLOG.md).

## The site

- [ ] The pages read against the documents of aildb and of
  aildb-desktop, which they were written from: no test compares a
  command, an option or a figure of a page with its source.
- [ ] The pages in Portuguese and in Spanish read by a person.
- [ ] The pictures of the window and of the installer drawn again,
  by `make shots` of aildb-desktop, after its window has the mark and
  the palette of the site: they show the ones before. The pages that
  tell of the window (`desktop/overview.md`, `desktop/views.md`) name
  its status pill, its score badge and its warm themes, and change
  with it.

## Publication

- [ ] The workflow `deploy` run on a machine of GitHub: it runs when
  its branch is merged, and its rsync was run from another machine
  ([deploy.md](deploy.md)).
- [ ] The server says nothing of how long a page is kept: a file of
  HTML, the icon, `sitemap.xml` and `images/social.png` are answered
  with their time and no `Cache-Control`, so a browser keeps one for
  a time it works out itself and may show a page of before a
  publication. The file of nginx is to say `no-cache` of what is not
  in `/assets/`, by which a browser asks whether its copy is the one
  that is served.
- [ ] The server has no address of IPv6 for `aildb.org`: the name has
  no record AAAA.

## Release and retrieval documentation

- [ ] `ENGINE_OF_DESKTOP` of `releases-core.mjs` is given a line for
  each release of aildb-desktop, by the tag of aildb that its
  `Cargo.toml` names: no release says which engine it installs.
