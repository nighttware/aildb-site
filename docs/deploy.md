# The publication

The site is served at https://aildb.org by a server of nginx, as
files, and is written there by the workflow `deploy` when `main`
changes. GitHub Pages serves nothing of it.

## The workflow

`.github/workflows/deploy.yml` runs on a push to `main`, and when it
is started by hand. It runs `make test`, which builds the site into
`site/.vitepress/dist`, and then:

```
rsync -az --delete -e "ssh -i KEY ..." site/.vitepress/dist/ aildb-site@aildb.org:./
```

which writes the files that are new or changed and takes away those
that are no longer built. Then it fetches
`https://aildb.org/hashmap.json`, which names every page with the
hash of its bytes, and compares it with the one it built: a
publication that the server does not serve fails the workflow.

One run publishes at a time; a second waits for the first.

The workflow `test` runs `make test` for a pull request and
publishes nothing.

## The secrets

The repository has two secrets, which no file of it has:

- `DEPLOY_SSH_KEY`: the private key, of ed25519, that the server
  takes for the user `aildb-site`. It was made on 2026-12-14 for
  this and is kept nowhere else.
- `DEPLOY_KNOWN_HOSTS`: the line of `known_hosts` with the key of
  the server under the name `aildb.org`. The workflow connects with
  `StrictHostKeyChecking=yes`, so it writes to no other machine that
  answers to the name.

A new key is made with `ssh-keygen -t ed25519`, its public half put
in the place of the old one in `authorized_keys` on the server, and
its private half given to `gh secret set DEPLOY_SSH_KEY`.

## The server

It is the machine that `aildb.org` and `www.aildb.org` name, of
Ubuntu 24.04 with nginx 1.24, and it serves other sites, each with a
file of its own in `/etc/nginx/sites-available` and a certificate of
its own. What is of this site there:

- The user `aildb-site`, which has no password and is in no group
  but its own. Its `~/.ssh/authorized_keys` has one line:

  ```
  command="/usr/bin/rrsync -wo /var/www/aildb.org/html",restrict ssh-ed25519 ...
  ```

  `rrsync`, which is of the package of rsync, runs rsync and nothing
  else, in that directory and nowhere above it, for writing alone,
  and `restrict` gives the key no terminal and no forwarding.
- `/var/www/aildb.org/html`, the root of the site, which that user
  owns.
- `/etc/nginx/sites-available/aildb.org`, with its link in
  `sites-enabled`. `aildb.org` serves the root over HTTP/2: an
  address `/NAME` is the file `NAME.html`
  (`try_files $uri $uri.html $uri/ =404`), an address that is no
  file is answered 404 with the page `404.html` of the site, and
  gzip compresses HTML, CSS, JavaScript, JSON, XML and SVG. A file
  of `/assets/`, whose name has the hash of its bytes, is kept by a
  browser for a year (`public, max-age=31536000, immutable`), static
  `.svg`, `.png` and `.css` files outside `/assets/` for 30 days
  (`public, max-age=2592000`), and everything else (HTML pages,
  `sitemap.xml`, `robots.txt`, `hashmap.json` and 404 responses)
  says `no-cache` so browsers revalidate. Responses carry
  `Strict-Transport-Security`, `Content-Security-Policy`,
  `Cross-Origin-Opener-Policy`, `X-Frame-Options`,
  `X-Content-Type-Options` and `Referrer-Policy`.
  `/docs/`, `/pt/docs/` and `/es/docs/`, which are directories
  without a page and were answered 403, are redirected to their
  `getting-started/` since 2026-12-30.
  `www.aildb.org` is answered over HTTP/2 with HSTS and a
  redirection to `https://aildb.org`, and so is every address of
  HTTP.
- The certificate `aildb.org` of Let's Encrypt, for the two names,
  in `/etc/letsencrypt/live/aildb.org`. It was asked on 2026-12-14
  with `certbot --nginx --cert-name aildb.org -d aildb.org -d
  www.aildb.org --redirect`, which wrote the lines of the
  certificate and of the redirection into the file of the site and
  into no other. The timer `certbot.timer` of the server renews it
  with the others.

Nothing of another site was changed: a file was added, none was
edited.

## What was checked

On 2026-12-14, from a machine that is not the server, after the site
of the commit `812bd46` was written there by the rsync above with
the key of the workflow:

- `https://aildb.org/`, `/pt/`, `/es/`,
  `/docs/getting-started/installation` and
  `/pt/docs/guides/mcp-integration` are answered 200, and
  `/nope` 404 with the page of the site.
- `http://aildb.org/a` and `https://www.aildb.org/a` are redirected
  to `https://aildb.org/a`; `http://www.aildb.org/a` to
  `https://www.aildb.org/a`, and from there.
- The certificate that is served names `aildb.org` and
  `www.aildb.org`, and `certbot renew --cert-name aildb.org
  --dry-run` succeeds.
- With the key, `ssh aildb-site@aildb.org ls /etc` is refused (`does
  not run rsync`), a file is not read back (`reading from write-only
  server is not allowed`) and a path with `..` is refused.
- Six other sites of the server answer with the status and the
  certificate, by its SHA-256 fingerprint, that they had before; the
  list of `certbot certificates` is the one of before with
  `aildb.org` added; and `/etc/nginx` differs from a copy taken
  before by the file of the site and its link alone.

The workflow `deploy` itself runs when its branch is merged into
`main`, and was not run before that.

On 2026-12-30, after the redirection of `/docs/` was added to the
file of the site, from a copy of it, with `nginx -t` and a reload:
`/docs`, `/docs/`, `/pt/docs/` and `/es/docs` are answered 301 to the
`getting-started/` of their language, which is answered 200,
`/docs/cli/commands` and `/pt/` 200 and `/nope` 404.

On 2026-12-30, after HTTP/2, `gzip_types` for CSS, JS, JSON, XML and
SVG, `Cache-Control` policies and security headers were added to
`/etc/nginx/sites-available/aildb.org` (copied first to
`/root/aildb.org.nginx.2026-12-30.bak`, tested with `nginx -t` and
applied by `systemctl reload nginx`):

- `/`, `/assets/style.*.css`, `/assets/chunks/framework.*.js`,
  `/vp-icons.css` and `/mark-dark.svg` are served over `HTTP/2` with
  `content-encoding: gzip` and `vary: Accept-Encoding`
  (`style.*.css` drops from 127,104 bytes to 23,241 bytes and
  `framework.*.js` from 118,268 bytes to 46,303 bytes).
- `/` and `/nope` (and `/assets/nope.css`) answer
  `cache-control: no-cache`; `/assets/*` answers
  `public, max-age=31536000, immutable`; `/vp-icons.css` and
  `/mark-dark.svg` answer `public, max-age=2592000`.
- Every response carries `Strict-Transport-Security`,
  `Content-Security-Policy`, `Cross-Origin-Opener-Policy`,
  `X-Frame-Options`, `X-Content-Type-Options` and `Referrer-Policy`,
  and headless Chrome reports no CSP violations on `/` or
  `/docs/getting-started/installation`.
- All other sites hosted on the server answer with the same HTTP
  status codes as before the reload.
