# TODO

What is left to do. What is done is in [BACKLOG.md](BACKLOG.md).

## The site

- [ ] The pages read against the documents of aildb and of
  aildb-desktop, which they were written from: no test compares a
  command, an option or a figure of a page with its source.
- [ ] The pages in Portuguese and in Spanish read by a person.
- [ ] The version of the release: the pictures and the pages of the
  window are those of aildb-desktop 0.3.0, which is not released, and
  the names of the files, the lists without the network and
  `release-fixture.json` those of 0.2.0. They change with the release,
  before which this is not to be merged.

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
- [ ] The site given to Google Search Console and to Bing Webmaster
  Tools, with `https://aildb.org/sitemap.xml`: each asks for an
  account and for a proof of the domain, and until then nothing says
  which pages are in their indexes.
- [ ] The server has no address of IPv6 for `aildb.org`: the name has
  no record AAAA.

## Release and retrieval documentation

- [ ] `ENGINE_OF_DESKTOP` of `releases-core.mjs` is given a line for
  each release of aildb-desktop, by the tag of aildb that its
  `Cargo.toml` names: no release says which engine it installs.
