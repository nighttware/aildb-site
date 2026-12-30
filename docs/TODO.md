# TODO

What is left to do. What is done is in [BACKLOG.md](BACKLOG.md).

## The site

- [ ] The pages read against the documents of aildb and of
  aildb-desktop, which they were written from: no test compares a
  command, an option or a figure of a page with its source.
- [ ] The pages in Portuguese and in Spanish read by a person.

## Publication

- [ ] The workflow `deploy` run on a machine of GitHub: it runs when
  its branch is merged, and its rsync was run from another machine
  ([deploy.md](deploy.md)).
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
