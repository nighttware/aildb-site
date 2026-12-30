// The mark of aildb and the drawing that opens it, as numbers: a sheet of
// records with the nearest of them lit, and a sheet under it. The first page,
// the icons and the picture of a link are drawn from here.

/** The mark in 24 by 24, for 24 points and more. */
export const MARK = {
  stroke: 1.9,
  sheet: '12,2.5 21.5,8 12,13.5 2.5,8',
  found: '14.3,6 17.8,8 14.3,10 10.8,8',
  other: '8.3,6.9 10.2,8 8.3,9.1 6.4,8',
  under: '2.5,14.5 12,20 21.5,14.5',
}

/** The mark for 20 points and less: the record that was found, alone and larger. */
export const MARK_SMALL = {
  stroke: 2,
  sheet: '12,2 22,8 12,14 2,8',
  found: '12.9,5.6 17,8 12.9,10.4 8.8,8',
  under: '2,15 12,21 22,15',
}

/** The mark as a file of SVG of one colour. */
export function markSvg(mark, color) {
  return [
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke-linecap="round" stroke-linejoin="round">`,
    `  <polygon points="${mark.sheet}" stroke="${color}" stroke-width="${mark.stroke}"/>`,
    `  <polygon points="${mark.found}" fill="${color}"/>`,
    ...(mark.other ? [`  <polygon points="${mark.other}" fill="${color}" fill-opacity="0.5"/>`] : []),
    `  <polyline points="${mark.under}" stroke="${color}" stroke-width="${mark.stroke}"/>`,
    `</svg>`,
    ``,
  ].join('\n')
}

/** The icon of a tab: the small mark, in the colour that is seen on a light bar and on a dark one. */
export function iconSvg(light, dark) {
  const style = `  <style>svg { color: ${light} } @media (prefers-color-scheme: dark) { svg { color: ${dark} } }</style>`
  return markSvg(MARK_SMALL, 'currentColor').replace('>\n', `>\n${style}\n`)
}

/** The colours of a palette of `style.css` (`:root` or `.dark`), by their names. */
export function paletteOf(css, selector) {
  const block = css.slice(css.indexOf(`${selector} {`))
  const found = block.slice(0, block.indexOf('}')).matchAll(/--aildb-([\w-]+): ([^;]+);/g)
  return Object.fromEntries([...found].map(([, name, value]) => [name, value]))
}

const CX = 210
const HALF_W = 196
const HALF_H = 111
const LAYER = 50
const GAP = 14
const TOP = HALF_H + 10

const points = (...pairs) => pairs.map((p) => p.join(',')).join(' ')
const record = (x, y, r) =>
  points([x, y - r * 0.566], [x + r, y], [x, y + r * 0.566], [x - r, y])
const SLOPE = (HALF_H / HALF_W).toFixed(4)

/**
 * The mark opened: the sheet with the records, and under it a layer for each
 * thing that the file holds, between the two sheets.
 */
export function openedMark(layers) {
  const first = TOP + 30
  const drawn = layers.map((label, i) => {
    const y = first + i * (LAYER + GAP)
    return {
      label,
      left: points([CX - HALF_W, y], [CX, y + HALF_H], [CX, y + HALF_H + LAYER], [CX - HALF_W, y + LAYER]),
      right: points([CX, y + HALF_H], [CX + HALF_W, y], [CX + HALF_W, y + LAYER], [CX, y + HALF_H + LAYER]),
      text: `matrix(1 -${SLOPE} 0 1 ${CX + 20} ${y + HALF_H + LAYER / 2 - 5})`,
    }
  })
  const end = first + layers.length * (LAYER + GAP) + 6
  return {
    viewBox: `0 0 420 ${end + HALF_H + 12}`,
    stroke: 14,
    sheet: points([CX, TOP - HALF_H], [CX + HALF_W, TOP], [CX, TOP + HALF_H], [CX - HALF_W, TOP]),
    found: record(CX + 62, TOP + 14, 36),
    others: [[-96, 2], [-52, -34], [-44, 30], [-4, -62], [-6, 66], [4, -6], [108, -20]].map(([x, y]) =>
      record(CX + x, TOP + y, 13),
    ),
    layers: drawn,
    name: `matrix(1 ${SLOPE} 0 1 ${CX - HALF_W + 18} ${first + LAYER / 2 + 17})`,
    under: points([CX - HALF_W, end], [CX, end + HALF_H], [CX + HALF_W, end]),
  }
}
