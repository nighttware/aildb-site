// Writes what is drawn from the mark (`.vitepress/theme/composables/mark.mjs`)
// into `public/`: the icon, the mark of the bar at the top in each palette,
// and `images/social.png`, the picture a link to the site is shown with. It is
// run by hand when the mark or the palette changes, with a Chrome or a
// Chromium, which CHROME names: `node scripts/social-image.mjs`.
import { execFileSync } from 'node:child_process'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'

import { MARK, iconSvg, markSvg, openedMark, paletteOf } from '../.vitepress/theme/composables/mark.mjs'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const css = fs.readFileSync(path.join(root, '.vitepress/theme/style.css'), 'utf8')

const light = paletteOf(css, ':root')
const dark = paletteOf(css, '.dark')

const write = (name, text) => fs.writeFileSync(path.join(root, 'public', name), text)
write('mark-light.svg', markSvg(MARK, light.accent))
write('mark-dark.svg', markSvg(MARK, dark.accent))
write('favicon.svg', iconSvg(light.accent, dark.accent))

const font = (family, file, weight) => {
  const url = pathToFileURL(path.join(root, 'node_modules/@fontsource', file))
  return `@font-face { font-family: '${family}'; font-weight: ${weight}; src: url('${url}') }`
}
const d = openedMark(['Vectors', 'Metadata', 'Text chunks', 'The original files', 'The manifest'])
const label = `font-family="Fira Sans" font-size="18" font-weight="500" fill="${dark.text}"`
const page = `<!doctype html><meta charset="utf-8"><style>
${font('Fira Sans', 'fira-sans/files/fira-sans-latin-400-normal.woff2', 400)}
${font('Fira Sans', 'fira-sans/files/fira-sans-latin-500-normal.woff2', 500)}
${font('Fira Mono', 'fira-mono/files/fira-mono-latin-500-normal.woff2', 500)}
body { margin: 0; width: 1200px; height: 630px; box-sizing: border-box; padding: 0 72px; display: flex; align-items: center; gap: 40px; font-family: 'Fira Sans'; background: ${dark.canvas}; color: ${dark.text} }
.name { display: flex; align-items: center; gap: 16px; font-size: 48px; font-weight: 500; letter-spacing: -0.02em }
.name svg { width: 54px }
h1 { margin: 34px 0; font-size: 62px; line-height: 66px; font-weight: 500; letter-spacing: -0.03em }
p { margin: 0; font-size: 26px; line-height: 36px; color: ${dark['text-secondary']} }
</style>
<div style="flex: 1"><div class="name">${markSvg(MARK, dark.accent)}aildb</div>
<h1>Local vector search in one portable file</h1>
<p>No server. Embeddings built in.<br>Text, documents, pictures, recordings and videos.</p></div>
<svg width="380" viewBox="${d.viewBox}" fill="none" stroke-linejoin="round">
<polygon points="${d.sheet}" fill="${dark.surface}" stroke="${dark.accent}" stroke-width="${d.stroke}"/>
${d.others.map((o) => `<polygon points="${o}" fill="${dark['border-strong']}"/>`).join('')}
<polygon points="${d.found}" fill="${dark.accent}"/>
${d.layers.map((l) => `<polygon points="${l.left}" fill="${dark['surface-alt']}"/><polygon points="${l.right}" fill="${dark['surface-hover']}"/><text transform="${l.text}" ${label}>${l.label}</text>`).join('')}
<text transform="${d.name}" font-family="Fira Mono" font-size="18" font-weight="500" fill="${dark.accent}">index.aildb</text>
<polyline points="${d.under}" stroke="${dark.accent}" stroke-width="${d.stroke}" stroke-linecap="round"/>
</svg>`

const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'aildb-social-'))
try {
  const html = path.join(dir, 'card.html')
  fs.writeFileSync(html, page)
  execFileSync(
    process.env.CHROME ?? 'google-chrome',
    [
      '--headless', '--disable-gpu', '--hide-scrollbars', '--force-device-scale-factor=1',
      '--window-size=1200,630', '--virtual-time-budget=3000', '--allow-file-access-from-files',
      `--screenshot=${path.join(root, 'public/images/social.png')}`, pathToFileURL(html).href,
    ],
    { stdio: 'ignore' },
  )
} finally {
  fs.rmSync(dir, { recursive: true })
}
