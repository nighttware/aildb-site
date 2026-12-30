// The pictures of the window and of the installer. They are files of the
// theme and not of `public/`, so that the build gives each a name with the
// hash of its bytes, in `/assets/`: a picture that is drawn again has another
// address, and no browser shows the one it kept under the old address.
const files = import.meta.glob('../shots/*.webp', {
  eager: true,
  query: '?url',
  import: 'default',
}) as Record<string, string>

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
