// What a search engine and a page that shows a link are told of each page:
// its address, the same page in the other languages, and what a link to it
// is drawn with. It is apart from the configuration so that a test calls it.

export const SITE = 'https://aildb.org'

// The languages of the site: where the pages of each begin, what a search
// engine is told the language is, and what Open Graph is.
export const LOCALES = [
  { prefix: '', hreflang: 'en', og: 'en_US' },
  { prefix: 'pt/', hreflang: 'pt-BR', og: 'pt_BR' },
  { prefix: 'es/', hreflang: 'es', og: 'es_ES' },
]

export const SOCIAL_IMAGE = { path: '/images/social.png', width: 1200, height: 630 }

/** The language of a page and its path without the prefix of that language. */
export function localeOf(relativePath) {
  for (const locale of LOCALES.slice(1)) {
    if (relativePath.startsWith(locale.prefix)) {
      return { locale, rest: relativePath.slice(locale.prefix.length) }
    }
  }
  return { locale: LOCALES[0], rest: relativePath }
}

/** The path a page is served at, as the site links to it: no `.md`, no `index`. */
export function pagePath(relativePath) {
  return '/' + relativePath.replace(/(^|\/)index\.md$/, '$1').replace(/\.md$/, '')
}

/** The whole address of a page. */
export function pageUrl(relativePath) {
  return SITE + pagePath(relativePath)
}

/**
 * The elements of the head of one page: its canonical address, the page in
 * each language with the one for a language that is none of them, and what
 * Open Graph and a card of Twitter are drawn with.
 */
export function seoHead({ relativePath, title, description }) {
  const { locale, rest } = localeOf(relativePath)
  const url = pageUrl(relativePath)
  const image = SITE + SOCIAL_IMAGE.path
  const head = [['link', { rel: 'canonical', href: url }]]
  for (const other of LOCALES) {
    head.push(['link', { rel: 'alternate', hreflang: other.hreflang, href: pageUrl(other.prefix + rest) }])
  }
  head.push(['link', { rel: 'alternate', hreflang: 'x-default', href: pageUrl(rest) }])
  head.push(
    ['meta', { property: 'og:type', content: rest === 'index.md' ? 'website' : 'article' }],
    ['meta', { property: 'og:site_name', content: 'aildb' }],
    ['meta', { property: 'og:title', content: title }],
    ['meta', { property: 'og:description', content: description }],
    ['meta', { property: 'og:url', content: url }],
    ['meta', { property: 'og:locale', content: locale.og }],
  )
  for (const other of LOCALES) {
    if (other !== locale) head.push(['meta', { property: 'og:locale:alternate', content: other.og }])
  }
  head.push(
    ['meta', { property: 'og:image', content: image }],
    ['meta', { property: 'og:image:width', content: String(SOCIAL_IMAGE.width) }],
    ['meta', { property: 'og:image:height', content: String(SOCIAL_IMAGE.height) }],
    ['meta', { name: 'twitter:card', content: 'summary_large_image' }],
    ['meta', { name: 'twitter:title', content: title }],
    ['meta', { name: 'twitter:description', content: description }],
    ['meta', { name: 'twitter:image', content: image }],
  )
  if (rest === 'index.md') {
    head.push(['script', { type: 'application/ld+json' }, JSON.stringify(software({ url, description, locale }))])
  }
  return head
}

/** What the first page says of the program to a search engine, as schema.org writes it. */
export function software({ url, description, locale }) {
  return {
    '@context': 'https://schema.org',
    '@type': 'SoftwareApplication',
    name: 'aildb',
    description,
    url,
    inLanguage: locale.hreflang,
    applicationCategory: 'DeveloperApplication',
    keywords: 'vector database, semantic search, RAG, retrieval-augmented generation, embeddings, MCP, local, llama.cpp',
    operatingSystem: 'Linux, Windows, macOS',
    license: 'https://www.apache.org/licenses/LICENSE-2.0',
    downloadUrl: 'https://github.com/nighttware/aildb-desktop/releases',
    offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD' },
    sameAs: ['https://github.com/nighttware/aildb', 'https://github.com/nighttware/aildb-desktop'],
  }
}
