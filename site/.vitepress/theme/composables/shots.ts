// The pictures of the window and of the installer. They are files of the
// theme and not of `public/`, so that the build gives each a name with the
// hash of its bytes, in `/assets/`: a picture that is drawn again has another
// address, and no browser shows the one it kept under the old address.
const files = import.meta.glob('../shots/*.webp', {
  eager: true,
  query: '?url',
  import: 'default',
}) as Record<string, string>

// Smaller widths of the pictures of the window, served through srcset so a
// narrower screen does not download the full 2400 px image.
const resized = import.meta.glob('../shots/*/*.webp', {
  eager: true,
  query: '?url',
  import: 'default',
}) as Record<string, string>

const RESIZED_WIDTHS = [720, 1040] as const

/**
 * The address of a picture, by the name a page writes it with
 * (`/images/shots/NAME.webp`, or `NAME.webp`). A page that names a picture
 * that is not there fails the build.
 */
export function shot(path: string): string {
  const name = path.split('/').pop()
  const url = files[`../shots/${name}`]
  if (!url) throw new Error(`no picture of the name ${path} in theme/shots`)
  return url
}

/**
 * The `srcset` of a picture, with every smaller width that is present beside
 * the full-size image.
 */
export function shotSrcset(path: string, fullWidth = 2400): string {
  const name = path.split('/').pop()
  const full = shot(path)
  const candidates = RESIZED_WIDTHS
    .map((width) => {
      const url = resized[`../shots/${width}/${name}`]
      return url ? `${url} ${width}w` : ''
    })
    .filter(Boolean)
  candidates.push(`${full} ${fullWidth}w`)
  return candidates.join(', ')
}
