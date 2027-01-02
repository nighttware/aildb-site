import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

import { SITE, LOCALES, SOCIAL_IMAGE, pagePath, seoHead, sourcesOf, withLastChange } from '../.vitepress/seo.mjs'
import { MARK, iconSvg, markSvg, openedMark, paletteOf } from '../.vitepress/theme/composables/mark.mjs'
import {
  detectPlatformFromEnv,
  parseRelease,
  formatBytes,
  FALLBACK_RELEASES,
  FALLBACK_ENGINE_RELEASES,
  PLATFORM_ORDER,
  parseEngineRelease,
  engineReleases,
  engineOfDesktop,
} from '../.vitepress/theme/composables/releases-core.mjs'
import * as model from '../.vitepress/theme/composables/search-model.mjs'
import { ARCHITECTURE, BLOCKS, FLOWS, LAYERS, MODES, SOURCES, STEPS } from '../.vitepress/theme/i18n/architecture.mjs'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const siteRoot = path.resolve(__dirname, '..')

function walkMarkdown(dir, base = dir) {
  const out = []
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name)
    if (entry.isDirectory()) {
      out.push(...walkMarkdown(full, base))
    } else if (entry.name.endsWith('.md')) {
      out.push(path.relative(base, full).replace(/\\/g, '/'))
    }
  }
  return out.sort()
}

test('detectPlatformFromEnv identifies Linux x86_64 and ARM64', () => {
  const x64 = detectPlatformFromEnv({
    userAgent: 'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36',
    platform: 'Linux x86_64',
    uaPlatform: 'Linux',
    uaArch: 'x86',
  })
  assert.equal(x64.platformId, 'linux-x86_64')
  assert.equal(x64.archConfirmed, true)
  assert.equal(x64.siblingId, 'linux-aarch64')

  const arm = detectPlatformFromEnv({
    userAgent: 'Mozilla/5.0 (X11; Linux aarch64) AppleWebKit/537.36',
    platform: 'Linux aarch64',
    uaPlatform: 'Linux',
    uaArch: 'arm',
  })
  assert.equal(arm.platformId, 'linux-aarch64')
  assert.equal(arm.archConfirmed, true)
  assert.equal(arm.siblingId, 'linux-x86_64')
})

test('detectPlatformFromEnv identifies Windows x86_64', () => {
  const win = detectPlatformFromEnv({
    userAgent: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64)',
    platform: 'Win32',
    uaPlatform: 'Windows',
    uaArch: 'x86',
  })
  assert.equal(win.platformId, 'windows-x86_64')
  assert.equal(win.archConfirmed, true)
  assert.equal(win.siblingId, null)
})

test('detectPlatformFromEnv identifies macOS Apple Silicon, Intel, and masked Safari/Firefox', () => {
  const mSeries = detectPlatformFromEnv({
    userAgent: 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7)',
    platform: 'MacIntel',
    uaPlatform: 'macOS',
    uaArch: 'arm',
  })
  assert.equal(mSeries.platformId, 'macos-aarch64')
  assert.equal(mSeries.archConfirmed, true)
  assert.equal(mSeries.siblingId, 'macos-x86_64')

  const mWebgl = detectPlatformFromEnv({
    userAgent: 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7)',
    platform: 'MacIntel',
    webglRenderer: 'Apple M2 Pro',
  })
  assert.equal(mWebgl.platformId, 'macos-aarch64')
  assert.equal(mWebgl.archConfirmed, true)

  const intel = detectPlatformFromEnv({
    userAgent: 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7)',
    platform: 'MacIntel',
    uaPlatform: 'macOS',
    uaArch: 'x86',
  })
  assert.equal(intel.platformId, 'macos-x86_64')
  assert.equal(intel.archConfirmed, true)
  assert.equal(intel.siblingId, 'macos-aarch64')

  const masked = detectPlatformFromEnv({
    userAgent: 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7)',
    platform: 'MacIntel',
  })
  assert.equal(masked.platformId, 'macos-aarch64')
  assert.equal(masked.archConfirmed, false)
  assert.equal(masked.siblingId, 'macos-x86_64')
})

test('detectPlatformFromEnv ignores mobile user agents', () => {
  const mobile = detectPlatformFromEnv({
    userAgent: 'Mozilla/5.0 (Linux; Android 14; Pixel 8)',
    platform: 'Linux armv8l',
  })
  assert.equal(mobile.platformId, null)
  assert.equal(mobile.os, 'mobile')
})

test('parseRelease extracts all 5 installers, checksums, and 2 CUDA payloads', () => {
  const sample = {
    tag_name: 'v0.1.1',
    name: 'aildb-desktop 0.1.1',
    published_at: '2026-12-14T08:09:31Z',
    html_url: 'https://github.com/nighttware/aildb-desktop/releases/tag/v0.1.1',
    assets: [
      { name: 'aildb-installer-0.1.1-x86_64-linux.tar.gz', size: 54120408, browser_download_url: 'https://example/l64.tar.gz' },
      { name: 'aildb-installer-0.1.1-x86_64-linux.tar.gz.sha256', size: 108, browser_download_url: 'https://example/l64.tar.gz.sha256' },
      { name: 'aildb-installer-0.1.1-aarch64-linux.tar.gz', size: 52955630, browser_download_url: 'https://example/la64.tar.gz' },
      { name: 'aildb-installer-0.1.1-aarch64-linux.tar.gz.sha256', size: 109, browser_download_url: 'https://example/la64.tar.gz.sha256' },
      { name: 'aildb-installer-0.1.1-x86_64-windows.exe', size: 63396352, browser_download_url: 'https://example/win.exe' },
      { name: 'aildb-installer-0.1.1-x86_64-windows.exe.sha256', size: 107, browser_download_url: 'https://example/win.exe.sha256' },
      { name: 'aildb-installer-0.1.1-aarch64-macos.dmg', size: 17719255, browser_download_url: 'https://example/ma64.dmg' },
      { name: 'aildb-installer-0.1.1-aarch64-macos.dmg.sha256', size: 106, browser_download_url: 'https://example/ma64.dmg.sha256' },
      { name: 'aildb-installer-0.1.1-x86_64-macos.dmg', size: 18889154, browser_download_url: 'https://example/mx64.dmg' },
      { name: 'aildb-installer-0.1.1-x86_64-macos.dmg.sha256', size: 105, browser_download_url: 'https://example/mx64.dmg.sha256' },
      { name: 'aildb-payload-0.1.1-x86_64-linux-cuda.tar.gz', size: 1027241584, browser_download_url: 'https://example/cuda-l.tar.gz' },
      { name: 'aildb-payload-0.1.1-x86_64-linux-cuda.tar.gz.sha256', size: 111, browser_download_url: 'https://example/cuda-l.tar.gz.sha256' },
      { name: 'aildb-payload-0.1.1-x86_64-windows-cuda.tar.gz', size: 663559829, browser_download_url: 'https://example/cuda-w.tar.gz' },
      { name: 'aildb-payload-0.1.1-x86_64-windows-cuda.tar.gz.sha256', size: 113, browser_download_url: 'https://example/cuda-w.tar.gz.sha256' },
    ],
  }

  const parsed = parseRelease(sample)
  assert.equal(parsed.tag, 'v0.1.1')
  assert.equal(parsed.version, '0.1.1')
  for (const pid of PLATFORM_ORDER) {
    assert.ok(parsed.installers[pid], `missing installer for ${pid}`)
    assert.ok(parsed.installers[pid].sha256Url.endsWith('.sha256'))
  }
  assert.equal(parsed.cudaPayloads.length, 2)
  assert.equal(formatBytes(54120408), '51.6 MB')
  assert.equal(formatBytes(1027241584), '979.7 MB')
  assert.equal(formatBytes(2 * 1024 * 1024 * 1024), '2.00 GB')
})

test('the installer for Windows is read as an .msi and as the .exe of before', () => {
  for (const ext of ['msi', 'exe']) {
    const name = `aildb-installer-0.3.0-x86_64-windows.${ext}`
    const { installers } = parseRelease({ tag_name: 'v0.3.0', assets: [{ name, size: 1, browser_download_url: `https://example/${name}` }] })
    assert.equal(installers['windows-x86_64']?.name, name)
  }
  const names = Object.fromEntries(FALLBACK_RELEASES.map((r) => [r.version, r.installers['windows-x86_64'].name]))
  assert.ok(names['0.3.0'].endsWith('.msi'))
  assert.ok(names['0.2.0'].endsWith('.exe'))
})

test('fallback releases contain every platform', () => {
  assert.ok(FALLBACK_RELEASES.length >= 2)
  for (const rel of FALLBACK_RELEASES) {
    for (const pid of PLATFORM_ORDER) {
      assert.ok(rel.installers[pid], `${rel.tag} missing ${pid}`)
    }
  }
})

test('the releases of the engine are read apart from those of the desktop', () => {
  const asset = (name, size) => [
    { name, size, browser_download_url: `https://example/${name}` },
    { name: `${name}.sha256`, size: 99, browser_download_url: `https://example/${name}.sha256` },
  ]
  const whole = {
    tag_name: 'v0.5.0',
    published_at: '2027-01-02T01:20:11Z',
    html_url: 'https://github.com/nighttware/aildb/releases/tag/v0.5.0',
    assets: [
      ...asset('aildb-0.5.0-x86_64-linux.tar.gz', 8095712),
      ...asset('aildb-0.5.0-aarch64-linux.tar.gz', 7217279),
      ...asset('aildb-0.5.0-x86_64-windows.tar.gz', 6650692),
      ...asset('aildb-0.5.0-aarch64-macos.tar.gz', 7436309),
      ...asset('aildb-0.5.0-x86_64-macos.tar.gz', 7991161),
    ],
  }
  // a version before 0.3.0, which had no archive for three of the platforms
  const older = {
    tag_name: 'v0.2.3',
    assets: [...asset('aildb-0.2.3-x86_64-linux.tar.gz', 221007), ...asset('aildb-0.2.3-x86_64-windows.tar.gz', 256295)],
  }
  const parsed = parseEngineRelease(whole)
  assert.equal(parsed.version, '0.5.0')
  for (const pid of PLATFORM_ORDER) {
    assert.ok(parsed.archives[pid], `missing archive for ${pid}`)
    assert.ok(parsed.archives[pid].sha256Url.endsWith('.sha256'))
  }
  assert.equal(parsed.archives['macos-aarch64'].name, 'aildb-0.5.0-aarch64-macos.tar.gz')
  assert.equal(parsed.archives['linux-x86_64'].size, 8095712)

  const draft = { ...whole, tag_name: 'v9.9.9', draft: true }
  assert.deepEqual(
    engineReleases([draft, whole, older]).map((r) => r.tag),
    ['v0.5.0'],
  )
  assert.deepEqual(engineReleases(null), [])

  // what the page shows when GitHub does not answer is what it would have said
  const base = 'https://github.com/nighttware/aildb/releases/download/v0.5.0'
  for (const pid of PLATFORM_ORDER) {
    const { name, size } = parsed.archives[pid]
    assert.deepEqual(FALLBACK_ENGINE_RELEASES[0].archives[pid], {
      platformId: pid,
      name,
      size,
      url: `${base}/${name}`,
      sha256Url: `${base}/${name}.sha256`,
    })
  }
})

test('each release of the desktop names the engine it installs', () => {
  for (const rel of FALLBACK_RELEASES) {
    assert.match(engineOfDesktop(rel.version), /^\d+\.\d+\.\d+$/, rel.tag)
    assert.notEqual(engineOfDesktop(rel.version), rel.version)
  }
  assert.equal(engineOfDesktop('v0.1.1'), '0.3.1')
  assert.equal(engineOfDesktop('0.2.0'), '0.4.0')
  assert.equal(engineOfDesktop('0.3.0'), '0.4.1')
  assert.equal(engineOfDesktop('0.3.1'), '0.4.1')
  assert.equal(engineOfDesktop('0.3.2'), '0.5.0')
  assert.equal(engineOfDesktop('9.9.9'), '')
})

test('the download block shows both versions and the archive of the command line', () => {
  const vue = fs.readFileSync(path.join(siteRoot, '.vitepress/theme/components/DownloadMatrix.vue'), 'utf8')
  const template = vue.slice(vue.indexOf('<template>'))
  // the two versions, each beside its name
  assert.ok(template.includes('{{ t.desktopName }} {{ selectedRelease.tag }}'))
  assert.ok(template.includes('{{ t.engineName }} v{{ bundledEngine }}'))
  assert.ok(template.includes('{{ t.engineName }} {{ latestEngine.tag }}'))
  // the archive of the command line is before the panel that opens on a click
  const cli = template.indexOf('data-test="cli"')
  const panel = template.indexOf('v-if="showOffline"')
  assert.ok(cli > 0 && panel > cli)
  assert.ok(!template.slice(panel).includes('cliOnlyHeading'))
  const home = fs.readFileSync(path.join(siteRoot, '.vitepress/theme/components/HomePage.vue'), 'utf8')
  assert.ok(home.includes('{{ t.desktopName }} {{ latestRelease.tag }}'))
  assert.ok(home.includes('{{ t.engineName }} {{ latestEngine.tag }}'))
})

test('documentation has 100% file parity across EN, PT-BR, and ES', () => {
  const en = walkMarkdown(path.join(siteRoot, 'docs'))
  const pt = walkMarkdown(path.join(siteRoot, 'pt', 'docs'))
  const es = walkMarkdown(path.join(siteRoot, 'es', 'docs'))

  assert.equal(en.length, 17)
  assert.deepEqual(pt, en)
  assert.deepEqual(es, en)
})

test('the diagrams of the architecture have every text in the three languages', () => {
  // the same keys and the same kinds of value, whatever the language
  const shape = (value) => {
    if (Array.isArray(value)) return value.map(shape)
    if (value && typeof value === 'object') return Object.fromEntries(Object.entries(value).map(([k, v]) => [k, shape(v)]))
    if (typeof value === 'string') assert.ok(value.trim(), 'an empty text')
    return typeof value
  }
  assert.deepEqual(shape(ARCHITECTURE.pt), shape(ARCHITECTURE.en))
  assert.deepEqual(shape(ARCHITECTURE.es), shape(ARCHITECTURE.en))

  const nodes = LAYERS.flatMap(([, ids]) => ids)
  assert.deepEqual(Object.keys(SOURCES).sort(), [...nodes].sort())
  for (const t of Object.values(ARCHITECTURE)) {
    assert.deepEqual(Object.keys(t.nodes).sort(), [...nodes].sort())
    assert.deepEqual(Object.keys(t.layers), LAYERS.map(([layer]) => layer))
    assert.deepEqual(Object.keys(t.blocks), BLOCKS)
    assert.deepEqual(Object.keys(t.search.steps), STEPS)
    assert.deepEqual(Object.keys(t.search.modes), MODES)
  }
  for (const way of Object.values(FLOWS)) for (const id of way) assert.ok(nodes.includes(id), id)
})

test('the search that the architecture page draws follows the rules of the engine', () => {
  const { records, groups, slack } = model.INDEX
  for (const r of records) {
    const g = groups[r.group]
    assert.ok(Math.hypot(r.x - g.x, r.y - g.y) <= g.radius + 1e-9, `${r.id} is outside its group`)
    assert.ok(Math.hypot(r.x - r.ix, r.y - r.iy) <= slack, `${r.id} is farther from its integers than allowed`)
  }
  const shares = model.TABLE.map(([, share]) => share)
  assert.deepEqual(shares, [...shares].sort((a, b) => a - b))
  assert.equal(shares.at(-1), 1)

  let missed = 0
  let leftOut = 0
  for (let x = 10; x < model.WIDTH; x += 30) {
    for (let y = 10; y < model.HEIGHT; y += 30) {
      for (const kind of ['', 'md']) {
        const all = model.every({ x, y }, kind)
        // an exact search gives what reading every record gives
        const exact = model.search({ x, y }, 'exact', kind)
        assert.deepEqual(exact.nearest.map((r) => r.id), all.map((r) => r.id), `${x},${y} ${kind}`)
        assert.ok(exact.all.vectors <= exact.all.integers && exact.all.groups <= groups.length)
        leftOut += Number(exact.all.groups < groups.length)
        assert.equal(model.search({ x, y }, 'probes', kind).all.groups, model.PROBES)
        for (const mode of ['recall', 'probes']) {
          const found = model.search({ x, y }, mode, kind).nearest
          // the others give records that are there, and never a nearer one
          found.forEach((r, i) => assert.ok(r.far >= all[i].far))
          missed += Number(found.some((r, i) => r.id !== all[i].id))
        }
      }
    }
  }
  assert.ok(leftOut > 0, 'the page says that an exact search leaves groups out')
  assert.ok(missed > 0, 'the page says that they may miss records')
})

test('every versioned command of a page names the release of the fixture', () => {
  // the two versions the pages are written for; a page that names another is stale
  const fixture = JSON.parse(fs.readFileSync(path.join(__dirname, 'release-fixture.json'), 'utf8'))
  const { engine, desktop } = fixture
  assert.match(engine, /^\d+\.\d+\.\d+$/)
  assert.match(desktop, /^\d+\.\d+\.\d+$/)
  // what a page names of a release, and whose version it is
  const kinds = [
    [/aildb-installer-(\d+\.\d+\.\d+)-/g, desktop],
    [/aildb-payload-(\d+\.\d+\.\d+)-/g, desktop],
    [/\baildb-(\d+\.\d+\.\d+)-(?:x86_64|aarch64)-/g, engine],
    [/nighttware\/aildb", tag = "v(\d+\.\d+\.\d+)"/g, engine],
    [/localhost\/aildb(?:-cuda)?:(\d+\.\d+\.\d+)/g, engine],
  ]
  const found = {}
  for (const locale of ['docs', 'pt/docs', 'es/docs']) {
    const root = path.join(siteRoot, ...locale.split('/'))
    found[locale] = []
    for (const file of walkMarkdown(root)) {
      const text = fs.readFileSync(path.join(root, file), 'utf8')
      for (const [re, version] of kinds) {
        for (const m of text.matchAll(re)) {
          assert.equal(m[1], version, `${locale}/${file}: ${m[0]}`)
          found[locale].push(`${file}: ${m[0]}`)
        }
      }
    }
    // the installation page has the archive of the engine and a payload, the
    // library page the tag, the containers page the image
    assert.ok(found[locale].length >= 6, `${locale}: ${found[locale].length} versioned names`)
  }
  // and the three languages name the same things in the same pages
  assert.deepEqual(found['pt/docs'], found.docs)
  assert.deepEqual(found['es/docs'], found.docs)
})

test('a search that is shown with its result asks for what the result has', () => {
  // `aildb search` prints the text of a passage only with --data: a page that
  // shows a record with `data` after a command without it shows what the
  // command does not print. Since aildb 0.4.0 a record of the index of a
  // directory has `source` after its fields, and every search that a page
  // shows with its result is of a directory
  const shown = /```(?:bash|sh)\n((?:(?!```)[\s\S])*?aildb search(?:(?!```)[\s\S])*?)```\s*(?:(?!```|^#)[^\n]*\n)*?```json\n([^\n]+)\n/gm
  const counts = {}
  for (const locale of ['docs', 'pt/docs', 'es/docs']) {
    const root = path.join(siteRoot, ...locale.split('/'))
    counts[locale] = 0
    for (const file of walkMarkdown(root)) {
      const text = fs.readFileSync(path.join(root, file), 'utf8')
      for (const m of text.matchAll(shown)) {
        const [, command, line] = m
        const record = JSON.parse(line)
        const keys = ['rank', 'score', 'name', 'fields', 'source']
        if (/(^|\s)--data(\s|$)/.test(command)) keys.push('data')
        assert.deepEqual(Object.keys(record), keys, `${locale}/${file}: ${command.trim().split('\n')[0]}`)
        counts[locale] += 1
      }
    }
  }
  // the quickstart and the guide from a model to an answer, in each language
  assert.ok(counts.docs >= 2, `${counts.docs} searches with a result`)
  assert.equal(counts['pt/docs'], counts.docs)
  assert.equal(counts['es/docs'], counts.docs)
})

test('the figures of a run are the same in the three languages', () => {
  // a figure is copied from a report of the engine into the English page and
  // from there into the other two: a table that was changed in one language
  // alone has other numbers than the same table of another
  const figures = (locale, file) => {
    const text = fs.readFileSync(path.join(siteRoot, ...locale.split('/'), file), 'utf8')
    return text
      .split('\n')
      .filter((line) => line.startsWith('|'))
      .map((line) => (line.match(/\d+(?:[.,]\d+)?/g) ?? []).map((n) => n.replace(',', '.')).join(' '))
  }
  let rows = 0
  // the pages whose tables are figures of a run and nothing else
  for (const file of ['guides/model-to-answer.md']) {
    const en = figures('docs', file)
    assert.deepEqual(figures('pt/docs', file), en, `pt/docs/${file}`)
    assert.deepEqual(figures('es/docs', file), en, `es/docs/${file}`)
    rows += en.filter((row) => row !== '').length
  }
  assert.ok(rows >= 3, `${rows} rows with figures`)
})

test('no page says the date of a measurement', () => {
  const ui = '.vitepress/theme/i18n/ui.ts'
  const pages = ['index.md', 'docs', 'pt', 'es'].flatMap((name) =>
    name.endsWith('.md') ? [name] : walkMarkdown(path.join(siteRoot, name)).map((f) => `${name}/${f}`),
  )
  for (const file of [...pages, ui]) {
    // A version of the MCP protocol is named by a date, alone in its code span.
    const text = fs.readFileSync(path.join(siteRoot, file), 'utf8').replace(/`\d{4}-\d{2}-\d{2}`/g, '')
    assert.doesNotMatch(text, /\b20\d{2}-\d{2}-\d{2}\b/, `${file}: a date`)
  }
})

test('a table wider than the page is scrolled and not cut', () => {
  // the default theme draws a table as a block that scrolls sideways; a rule
  // of this theme that hides its overflow cuts the last columns of a wide
  // table away, with no way to reach them
  const css = fs.readFileSync(path.join(siteRoot, '.vitepress/theme/style.css'), 'utf8')
  const rules = [...css.matchAll(/([^{}]+)\{([^{}]*)\}/g)].filter(([, selector]) =>
    selector
      .replace(/\/\*[\s\S]*?\*\//g, '')
      .split(',')
      .some((one) => one.trim() === '.vp-doc table'),
  )
  assert.ok(rules.length > 0, 'style.css has no rule for .vp-doc table')
  for (const [, , body] of rules) {
    assert.doesNotMatch(body, /overflow(-x)?\s*:\s*(hidden|clip)/)
  }
  assert.ok(
    rules.some(([, , body]) => /overflow-x\s*:\s*auto/.test(body)),
    'the rule for .vp-doc table does not scroll sideways',
  )
})

test('a scrollbar that is held is of the accent', () => {
  // every scrollbar of the site is drawn by the rules of `::-webkit-scrollbar`
  // of the theme: its thumb under the pointer, and while it is dragged, has
  // the accent of the theme in use, light or dark
  const css = fs.readFileSync(path.join(siteRoot, '.vitepress/theme/style.css'), 'utf8')
  const rules = [...css.matchAll(/([^{}]+)\{([^{}]*)\}/g)].map(([, selector, body]) => ({
    selectors: selector
      .replace(/\/\*[\s\S]*?\*\//g, '')
      .split(',')
      .map((one) => one.trim()),
    body,
  }))
  for (const state of ['hover', 'active']) {
    const held = rules.filter((rule) =>
      rule.selectors.includes(`::-webkit-scrollbar-thumb:${state}`),
    )
    assert.ok(held.length > 0, `no rule for a thumb in the state ${state}`)
    for (const rule of held) {
      assert.match(rule.body, /background\s*:\s*var\(--aildb-accent\)\s*;/)
    }
  }
})

test('the site is served from the root of its domain', async () => {
  const { default: config } = await import('../.vitepress/config.mts')
  assert.equal(config.base, '/')
  const icon = config.head.find(([tag, attrs]) => tag === 'link' && attrs.rel === 'icon')
  assert.equal(icon[1].href, '/favicon.svg')
})

test('every page has a title and a description of its own', () => {
  // what a search engine shows of a page: a page without them is shown with
  // those of the site, the same for every page
  const front = (file) => {
    const text = fs.readFileSync(file, 'utf8')
    const block = /^---\n([\s\S]*?)\n---\n/.exec(text)
    assert.ok(block, `${file} has no front matter`)
    const value = (key) => {
      const line = new RegExp(`^${key}: (.*)$`, 'm').exec(block[1])
      assert.ok(line, `${file} has no ${key}`)
      return line[1].startsWith('"') ? JSON.parse(line[1]) : line[1]
    }
    return { title: value('title'), description: value('description') }
  }
  for (const locale of ['docs', 'pt/docs', 'es/docs']) {
    const root = path.join(siteRoot, ...locale.split('/'))
    const titles = new Set()
    const descriptions = new Set()
    const pages = walkMarkdown(root)
    for (const file of pages) {
      const { title, description } = front(path.join(root, file))
      assert.ok(title.length >= 20 && title.length <= 65, `${locale}/${file}: a title of ${title.length}`)
      assert.ok(
        description.length >= 110 && description.length <= 170,
        `${locale}/${file}: a description of ${description.length}`,
      )
      titles.add(title)
      descriptions.add(description)
    }
    assert.equal(titles.size, pages.length, `${locale}: two pages of one title`)
    assert.equal(descriptions.size, pages.length, `${locale}: two pages of one description`)
  }
})

test('a page says its address, its languages and what a link to it shows', () => {
  assert.equal(pagePath('index.md'), '/')
  assert.equal(pagePath('pt/index.md'), '/pt/')
  assert.equal(pagePath('docs/getting-started/index.md'), '/docs/getting-started/')
  assert.equal(pagePath('es/docs/cli/commands.md'), '/es/docs/cli/commands')

  const head = seoHead({ relativePath: 'pt/docs/cli/commands.md', title: 'T', description: 'D' })
  const links = (rel) => head.filter(([tag, attrs]) => tag === 'link' && attrs.rel === rel).map(([, attrs]) => attrs)
  const meta = (key) => head.find(([tag, attrs]) => tag === 'meta' && (attrs.property ?? attrs.name) === key)?.[1].content
  assert.deepEqual(links('canonical'), [{ rel: 'canonical', href: `${SITE}/pt/docs/cli/commands` }])
  assert.deepEqual(
    links('alternate').map((l) => [l.hreflang, l.href]),
    [
      ['en', `${SITE}/docs/cli/commands`],
      ['pt-BR', `${SITE}/pt/docs/cli/commands`],
      ['es', `${SITE}/es/docs/cli/commands`],
      ['x-default', `${SITE}/docs/cli/commands`],
    ],
  )
  assert.equal(meta('og:url'), `${SITE}/pt/docs/cli/commands`)
  assert.equal(meta('og:title'), 'T')
  assert.equal(meta('og:description'), 'D')
  assert.equal(meta('og:locale'), 'pt_BR')
  assert.equal(meta('og:type'), 'article')
  assert.equal(meta('twitter:card'), 'summary_large_image')
  assert.equal(meta('og:image'), SITE + SOCIAL_IMAGE.path)
  assert.ok(!head.some(([tag]) => tag === 'script'), 'a page of the documentation says nothing of the program')

  // the picture is there, and of the size the head says
  const png = fs.readFileSync(path.join(siteRoot, 'public', SOCIAL_IMAGE.path))
  assert.equal(png.readUInt32BE(16), SOCIAL_IMAGE.width)
  assert.equal(png.readUInt32BE(20), SOCIAL_IMAGE.height)

  // the first page of each language says what the program is, as schema.org writes it
  for (const locale of LOCALES) {
    const home = seoHead({ relativePath: `${locale.prefix}index.md`, title: 'T', description: 'D' })
    const script = home.find(([tag, attrs]) => tag === 'script' && attrs.type === 'application/ld+json')
    const said = JSON.parse(script[2])
    assert.equal(said['@type'], 'SoftwareApplication')
    assert.equal(said.url, `${SITE}/${locale.prefix}`)
    assert.equal(said.inLanguage, locale.hreflang)
    assert.equal(home.find(([, attrs]) => attrs.property === 'og:type')[1].content, 'website')
  }
})

test('a search engine is given the list of the pages', async () => {
  const { default: config } = await import('../.vitepress/config.mts')
  assert.equal(config.sitemap.hostname, SITE)
  const robots = fs.readFileSync(path.join(siteRoot, 'public/robots.txt'), 'utf8')
  assert.match(robots, new RegExp(`^Sitemap: ${SITE}/sitemap\\.xml$`, 'm'))
  assert.doesNotMatch(robots, /^Disallow: \/$/m)
  // the head of every page is that of seoHead, and a page that is not found is not listed
  const found = config.transformHead({ pageData: { relativePath: 'index.md' }, title: 'T', description: 'D' })
  assert.ok(found.some(([tag, attrs]) => tag === 'link' && attrs.rel === 'canonical' && attrs.href === `${SITE}/`))
  assert.deepEqual(config.transformHead({ pageData: { isNotFound: true, relativePath: '404.md' } }), [
    ['meta', { name: 'robots', content: 'noindex' }],
  ])
  // no element of Open Graph is the same for every page
  assert.ok(!config.head.some(([tag, attrs]) => tag === 'meta' && String(attrs.property).startsWith('og:')))
})

test('the list of the pages says when each was changed', () => {
  // the text of the first page is in the components and not in its file
  assert.deepEqual(sourcesOf('docs/cli/commands'), ['docs/cli/commands.md'])
  assert.deepEqual(sourcesOf('https://aildb.org/es/docs/getting-started/'), ['es/docs/getting-started/index.md'])
  for (const [url, file] of [['', 'index.md'], ['pt/', 'pt/index.md']]) {
    const files = sourcesOf(url)
    assert.equal(files[0], file)
    assert.ok(files.length > 1)
    for (const f of files) assert.ok(fs.existsSync(path.join(siteRoot, f)), f)
  }
  const items = withLastChange([{ url: 'docs/a' }, { url: 'docs/b' }], ([f]) => (f === 'docs/a.md' ? '2026-12-30T00:00:00Z' : ''))
  assert.deepEqual(items, [{ url: 'docs/a', lastmod: '2026-12-30T00:00:00Z' }, { url: 'docs/b' }])
  // a checkout of one commit gives every page the time of that commit
  const deploy = fs.readFileSync(path.join(siteRoot, '../.github/workflows/deploy.yml'), 'utf8')
  assert.match(deploy, /actions\/checkout@v5\n\s+with:\n\s+fetch-depth: 0/)
})

test('the lines of the title of the first page are apart in its text', () => {
  const vue = fs.readFileSync(path.join(siteRoot, '.vitepress/theme/components/HomePage.vue'), 'utf8')
  assert.ok(vue.includes('{{ `${line.trim()} ` }}</span>'))
})

test('a picture of the window has an address of its bytes', () => {
  // a file of `public/` is served under its name, and a browser that kept it
  // shows the old one after it is drawn again: the pictures are files of the
  // theme, which the build names with the hash of their bytes
  const shots = path.join(siteRoot, '.vitepress/theme/shots')
  const there = new Set(
    fs.readdirSync(shots, { withFileTypes: true }).filter((e) => e.isFile()).map((e) => e.name),
  )
  assert.ok(there.size >= 10, `${there.size} pictures`)
  assert.ok(!fs.existsSync(path.join(siteRoot, 'public/images/shots')), 'pictures in public/')
  for (const name of ['ThemeImage.vue', 'DesktopShowcase.vue']) {
    const vue = fs.readFileSync(path.join(siteRoot, '.vitepress/theme/components', name), 'utf8')
    assert.ok(vue.includes('shot('), `${name} does not ask for the address of a picture`)
    assert.ok(!vue.includes('withBase('), `${name} gives a picture the address it was written with`)
  }
  // every picture a page or the first page names is one of them
  const named = []
  for (const locale of ['docs', 'pt/docs', 'es/docs']) {
    const root = path.join(siteRoot, ...locale.split('/'))
    for (const file of walkMarkdown(root)) {
      const text = fs.readFileSync(path.join(root, file), 'utf8')
      assert.doesNotMatch(text, /!\[[^\]]*\]\(\/images\/shots\//, `${locale}/${file}: a picture outside ThemeImage`)
      for (const m of text.matchAll(/\/images\/shots\/([\w.-]+\.webp)/g)) named.push([`${locale}/${file}`, m[1]])
    }
  }
  const showcase = fs.readFileSync(path.join(siteRoot, '.vitepress/theme/components/DesktopShowcase.vue'), 'utf8')
  for (const m of showcase.matchAll(/\/images\/shots\/([\w.-]+\.webp)/g)) named.push(['DesktopShowcase.vue', m[1]])
  assert.ok(named.length >= 30, `${named.length} pictures named`)
  for (const [where, name] of named) assert.ok(there.has(name), `${where} names ${name}, which is not there`)
})

test('every picture of the window is shown in the palette of the page', () => {
  // a page in the light palette with a dark window on it: each picture has
  // the two files, and whoever draws one names both
  const shots = path.join(siteRoot, '.vitepress/theme/shots')
  const there = new Set(
    fs.readdirSync(shots, { withFileTypes: true }).filter((e) => e.isFile()).map((e) => e.name),
  )
  for (const name of there) {
    const pair = name.replace(/-(dark|light)\.webp$/, (_, which) => `-${which === 'dark' ? 'light' : 'dark'}.webp`)
    assert.notEqual(pair, name, `${name} says no palette`)
    assert.ok(there.has(pair), `${name} has no ${pair}`)
  }
  let drawn = 0
  for (const locale of ['docs', 'pt/docs', 'es/docs']) {
    const root = path.join(siteRoot, ...locale.split('/'))
    for (const file of walkMarkdown(root)) {
      const text = fs.readFileSync(path.join(root, file), 'utf8')
      for (const [block] of text.matchAll(/<ThemeImage\n[\s\S]*?\/>/g)) {
        const dark = /dark="\/images\/shots\/([\w-]+)-dark\.webp"/.exec(block)
        const light = /light="\/images\/shots\/([\w-]+)-light\.webp"/.exec(block)
        assert.ok(dark && light && dark[1] === light[1], `${locale}/${file}: ${block.split('\n')[1].trim()}`)
        drawn += 1
      }
    }
  }
  assert.ok(drawn >= 24, `${drawn} pictures drawn`)
  const showcase = fs.readFileSync(path.join(siteRoot, '.vitepress/theme/components/DesktopShowcase.vue'), 'utf8')
  const darks = [...showcase.matchAll(/dark: '\/images\/shots\/([\w-]+)-dark\.webp'/g)].map((m) => m[1])
  const lights = [...showcase.matchAll(/light: '\/images\/shots\/([\w-]+)-light\.webp'/g)].map((m) => m[1])
  assert.equal(darks.length, 5)
  assert.deepEqual(lights, darks)
  // every showcase picture has its smaller responsive widths in both palettes
  for (const width of [720, 1040]) {
    for (const base of darks) {
      for (const theme of ['dark', 'light']) {
        const file = path.join(shots, String(width), `${base}-${theme}.webp`)
        assert.ok(fs.existsSync(file), `missing responsive shot ${width}/${base}-${theme}.webp`)
      }
    }
  }
  assert.ok(showcase.includes('shotSrcset('), 'DesktopShowcase.vue does not build a srcset')
  assert.ok(showcase.includes('loading="lazy"'), 'DesktopShowcase.vue does not defer image loading')
})

test('the releases a page has without the network are those the pages name', () => {
  // a visitor whose browser does not reach GitHub is offered the first of
  // each list, and the pages name the versions of `release-fixture.json`
  const fixture = JSON.parse(fs.readFileSync(path.join(__dirname, 'release-fixture.json'), 'utf8'))
  assert.equal(FALLBACK_RELEASES[0].version, fixture.desktop)
  assert.equal(FALLBACK_ENGINE_RELEASES[0].version, fixture.engine)
  assert.equal(engineOfDesktop(FALLBACK_RELEASES[0].version), fixture.engine)
})

test('a text is read on what is under it, in both palettes', () => {
  // the contrast of WCAG 2 for a text of its usual size, 4.5 to 1
  const css = fs.readFileSync(path.join(siteRoot, '.vitepress/theme/style.css'), 'utf8')
  const luminance = (hex) => {
    const [r, g, b] = [1, 3, 5]
      .map((i) => parseInt(hex.slice(i, i + 2), 16) / 255)
      .map((c) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4))
    return 0.2126 * r + 0.7152 * g + 0.0722 * b
  }
  const contrast = (a, b) => {
    const [low, high] = [luminance(a), luminance(b)].sort((x, y) => x - y)
    return (high + 0.05) / (low + 0.05)
  }
  for (const selector of [':root', '.dark']) {
    const colors = paletteOf(css, selector)
    const pairs = [['accent-text', 'accent'], ['accent-text', 'accent-hover'], ['text', 'surface-hover'], ['text-secondary', 'surface-hover']]
    for (const text of ['text', 'text-secondary', 'text-muted', 'accent']) {
      for (const under of ['canvas', 'sidebar', 'surface', 'surface-alt']) pairs.push([text, under])
    }
    for (const [text, under] of pairs) {
      const found = contrast(colors[text], colors[under])
      assert.ok(found >= 4.5, `${selector}: ${text} on ${under} is ${found.toFixed(2)}`)
    }
  }
})

test('the mark is one drawing wherever it is shown', async () => {
  const css = fs.readFileSync(path.join(siteRoot, '.vitepress/theme/style.css'), 'utf8')
  const light = paletteOf(css, ':root')
  const dark = paletteOf(css, '.dark')
  const file = (name) => fs.readFileSync(path.join(siteRoot, 'public', name), 'utf8')
  assert.equal(file('mark-light.svg'), markSvg(MARK, light.accent))
  assert.equal(file('mark-dark.svg'), markSvg(MARK, dark.accent))
  assert.equal(file('favicon.svg'), iconSvg(light.accent, dark.accent))
  // opened, it has a layer for each thing that is named
  assert.deepEqual(openedMark(['a', 'b', 'c']).layers.map((l) => l.label), ['a', 'b', 'c'])
  // and the browser draws its own bar in the canvas of the page
  const { default: config } = await import('../.vitepress/config.mts')
  const bar = config.head.find(([, attrs]) => attrs.name === 'theme-color')
  assert.equal(bar[1].content, dark.canvas)
})

test('no component has a color of its own or the shape of a pill', () => {
  const dir = path.join(siteRoot, '.vitepress/theme/components')
  for (const name of fs.readdirSync(dir)) {
    const vue = fs.readFileSync(path.join(dir, name), 'utf8')
    const style = vue.slice(vue.indexOf('<style'))
    if (!vue.includes('<style')) continue
    assert.doesNotMatch(style, /#[0-9a-fA-F]{3,8}\b|rgba?\(/, `${name}: a color that is not of the palette`)
    for (const [, radius] of style.matchAll(/border-radius:\s*(\d+)px/g)) {
      assert.ok(Number(radius) <= 4, `${name}: a corner of ${radius}px`)
    }
  }
})

test('the first page has a main landmark, ordered headings, distinct checksum links and a sized logo', async () => {
  const home = fs.readFileSync(path.join(siteRoot, '.vitepress/theme/components/HomePage.vue'), 'utf8')
  assert.match(home, /<main class="aildb-home">/)
  assert.match(home, /<\/main>/)

  const dl = fs.readFileSync(path.join(siteRoot, '.vitepress/theme/components/DownloadMatrix.vue'), 'utf8')
  const dlTemplate = dl.slice(dl.indexOf('<template>'), dl.lastIndexOf('</template>'))
  assert.doesNotMatch(dlTemplate, /<h4\b/, 'DownloadMatrix skips h3 under an h2 section')
  assert.match(dlTemplate, /<h3>\{\{ t\.cliOnlyHeading \}\}<\/h3>/)
  const shaLinks = [...dlTemplate.matchAll(/<a\b[^>]*>\{\{\s*t\.sha256Label\s*\}\}<\/a>/g)]
  assert.equal(shaLinks.length, 3)
  for (const [link] of shaLinks) {
    assert.match(link, /:aria-label=/, 'SHA-256 link has no distinct aria-label')
  }

  const { default: config } = await import('../.vitepress/config.mts')
  assert.equal(config.themeConfig.logo.alt, '')
  for (const variant of ['light', 'dark']) {
    const img = config.themeConfig.logo[variant]
    assert.equal(typeof img.width, 'number')
    assert.equal(typeof img.height, 'number')
  }
})
