import { defineConfig } from 'vitepress'
import { SITE, seoHead, withLastChange } from './seo.mjs'

const BASE = '/'

// Auto-detect browser language on first visit to the root landing page.
// Respects explicit user choice stored in localStorage ('aildb-lang').
const langRedirectScript = `(() => {
  try {
    var base = '${BASE}';
    var path = window.location.pathname;
    if (path !== base && path !== base + 'index.html') return;
    if (window.localStorage.getItem('aildb-lang')) return;
    var langs = navigator.languages && navigator.languages.length
      ? navigator.languages
      : [navigator.language || 'en'];
    for (var i = 0; i < langs.length; i++) {
      var code = String(langs[i] || '').toLowerCase();
      if (code.indexOf('pt') === 0) {
        window.location.replace(base + 'pt/' + window.location.search + window.location.hash);
        return;
      }
      if (code.indexOf('es') === 0) {
        window.location.replace(base + 'es/' + window.location.search + window.location.hash);
        return;
      }
      if (code.indexOf('en') === 0) {
        return;
      }
    }
  } catch (_) {}
})();`

function sidebarEn() {
  return [
    {
      text: 'Getting Started',
      items: [
        { text: 'Overview', link: '/docs/getting-started/' },
        { text: 'Installation', link: '/docs/getting-started/installation' },
        { text: 'Quick Start', link: '/docs/getting-started/quickstart' },
      ],
    },
    {
      text: 'Desktop App',
      items: [
        { text: 'Workspace & Settings', link: '/docs/desktop/overview' },
        { text: 'Views Guide', link: '/docs/desktop/views' },
      ],
    },
    {
      text: 'CLI & Workflows',
      items: [
        { text: 'Directory Indexing', link: '/docs/cli/directory-indexing' },
        { text: 'Git Repositories', link: '/docs/cli/git-repositories' },
        { text: 'Custom Indexes & Filters', link: '/docs/cli/custom-indexes' },
        { text: 'CLI Reference', link: '/docs/cli/commands' },
      ],
    },
    {
      text: 'AI Agents & Models',
      items: [
        { text: 'MCP Server Integration', link: '/docs/guides/mcp-integration' },
        { text: 'Embeddings & GPU', link: '/docs/guides/embeddings-gpu' },
        { text: 'From a Model to a Cited Answer', link: '/docs/guides/model-to-answer' },
        { text: 'Docker & Podman', link: '/docs/guides/containers' },
      ],
    },
    {
      text: 'Advanced & Internals',
      items: [
        { text: 'Architecture', link: '/docs/advanced/architecture' },
        { text: 'Rust Library API', link: '/docs/advanced/rust-library' },
        { text: 'File Format & Durability', link: '/docs/advanced/format-durability' },
        { text: 'Performance & Benchmarks', link: '/docs/advanced/performance' },
      ],
    },
  ]
}

function sidebarPt() {
  return [
    {
      text: 'Primeiros Passos',
      items: [
        { text: 'Visão Geral', link: '/pt/docs/getting-started/' },
        { text: 'Instalação', link: '/pt/docs/getting-started/installation' },
        { text: 'Início Rápido', link: '/pt/docs/getting-started/quickstart' },
      ],
    },
    {
      text: 'Aplicativo Desktop',
      items: [
        { text: 'Workspace e Configurações', link: '/pt/docs/desktop/overview' },
        { text: 'Guia das Telas', link: '/pt/docs/desktop/views' },
      ],
    },
    {
      text: 'CLI e Fluxos',
      items: [
        { text: 'Indexação de Diretórios', link: '/pt/docs/cli/directory-indexing' },
        { text: 'Repositórios Git', link: '/pt/docs/cli/git-repositories' },
        { text: 'Índices Customizados e Filtros', link: '/pt/docs/cli/custom-indexes' },
        { text: 'Referência da CLI', link: '/pt/docs/cli/commands' },
      ],
    },
    {
      text: 'Agentes de IA e Modelos',
      items: [
        { text: 'Servidor MCP', link: '/pt/docs/guides/mcp-integration' },
        { text: 'Embeddings e GPU', link: '/pt/docs/guides/embeddings-gpu' },
        { text: 'Do modelo à resposta com fonte', link: '/pt/docs/guides/model-to-answer' },
        { text: 'Docker e Podman', link: '/pt/docs/guides/containers' },
      ],
    },
    {
      text: 'Avançado e Arquitetura',
      items: [
        { text: 'Arquitetura', link: '/pt/docs/advanced/architecture' },
        { text: 'Biblioteca Rust (API)', link: '/pt/docs/advanced/rust-library' },
        { text: 'Formato de Arquivo e Durabilidade', link: '/pt/docs/advanced/format-durability' },
        { text: 'Performance e Benchmarks', link: '/pt/docs/advanced/performance' },
      ],
    },
  ]
}

function sidebarEs() {
  return [
    {
      text: 'Primeros Pasos',
      items: [
        { text: 'Descripción General', link: '/es/docs/getting-started/' },
        { text: 'Instalación', link: '/es/docs/getting-started/installation' },
        { text: 'Inicio Rápido', link: '/es/docs/getting-started/quickstart' },
      ],
    },
    {
      text: 'Aplicación de Escritorio',
      items: [
        { text: 'Espacio de Trabajo y Ajustes', link: '/es/docs/desktop/overview' },
        { text: 'Guía de Vistas', link: '/es/docs/desktop/views' },
      ],
    },
    {
      text: 'CLI y Flujos',
      items: [
        { text: 'Indexación de Directorios', link: '/es/docs/cli/directory-indexing' },
        { text: 'Repositorios Git', link: '/es/docs/cli/git-repositories' },
        { text: 'Índices Personalizados y Filtros', link: '/es/docs/cli/custom-indexes' },
        { text: 'Referencia de CLI', link: '/es/docs/cli/commands' },
      ],
    },
    {
      text: 'Agentes de IA y Modelos',
      items: [
        { text: 'Integración del Servidor MCP', link: '/es/docs/guides/mcp-integration' },
        { text: 'Embeddings y GPU', link: '/es/docs/guides/embeddings-gpu' },
        { text: 'Del modelo a la respuesta con fuente', link: '/es/docs/guides/model-to-answer' },
        { text: 'Docker y Podman', link: '/es/docs/guides/containers' },
      ],
    },
    {
      text: 'Avanzado e Internos',
      items: [
        { text: 'Arquitectura', link: '/es/docs/advanced/architecture' },
        { text: 'API de Librería Rust', link: '/es/docs/advanced/rust-library' },
        { text: 'Formato de Archivo y Durabilidad', link: '/es/docs/advanced/format-durability' },
        { text: 'Rendimiento y Benchmarks', link: '/es/docs/advanced/performance' },
      ],
    },
  ]
}

export default defineConfig({
  title: 'aildb',
  description: 'aildb is a local vector database in one portable file: semantic search and RAG over folders, documents, pictures, recordings and videos, with no server.',
  base: BASE,
  appearance: 'dark',
  cleanUrls: true,
  lastUpdated: false,

  // the list of the pages for a search engine, which robots.txt names, each
  // with the time of its last change
  sitemap: { hostname: SITE, transformItems: (items) => withLastChange(items) },

  // each page says its own address, the same page in the other languages and
  // what a link to it is drawn with; a page that is not found is not listed
  transformHead({ pageData, title, description }) {
    if (pageData.isNotFound) return [['meta', { name: 'robots', content: 'noindex' }]]
    return seoHead({ relativePath: pageData.relativePath, title, description })
  },

  head: [
    ['link', { rel: 'icon', type: 'image/svg+xml', href: `${BASE}favicon.svg` }],
    ['meta', { name: 'theme-color', content: '#1A1B16' }],
    ['script', {}, langRedirectScript],
  ],

  locales: {
    root: {
      label: 'English',
      lang: 'en-US',
      themeConfig: {
        nav: [
          { text: 'Docs', link: '/docs/getting-started/', activeMatch: '/docs/' },
          { text: 'Download', link: '/#downloads' },
          { text: 'MCP', link: '/docs/guides/mcp-integration' },
          {
            text: 'Repositories',
            items: [
              { text: 'aildb (Engine, CLI, MCP, Rust)', link: 'https://github.com/nighttware/aildb' },
              { text: 'aildb-desktop (GUI & Installer)', link: 'https://github.com/nighttware/aildb-desktop' },
              { text: 'Desktop Releases', link: 'https://github.com/nighttware/aildb-desktop/releases' },
            ],
          },
        ],
        sidebar: { '/docs/': sidebarEn() },
        outline: { label: 'On this page', level: [2, 3] },
        docFooter: { prev: 'Previous', next: 'Next' },
        returnToTopLabel: 'Back to top',
        sidebarMenuLabel: 'Menu',
        darkModeSwitchLabel: 'Appearance',
        langMenuLabel: 'Language',
      },
    },
    pt: {
      label: 'Português',
      lang: 'pt-BR',
      link: '/pt/',
      description: 'aildb é um banco de dados vetorial local em um único arquivo portátil: busca semântica e RAG em pastas, documentos, imagens, gravações e vídeos, sem servidor.',
      themeConfig: {
        nav: [
          { text: 'Documentação', link: '/pt/docs/getting-started/', activeMatch: '/pt/docs/' },
          { text: 'Download', link: '/pt/#downloads' },
          { text: 'MCP', link: '/pt/docs/guides/mcp-integration' },
          {
            text: 'Repositórios',
            items: [
              { text: 'aildb (Motor, CLI, MCP, Rust)', link: 'https://github.com/nighttware/aildb' },
              { text: 'aildb-desktop (App e Instalador)', link: 'https://github.com/nighttware/aildb-desktop' },
              { text: 'Releases Desktop', link: 'https://github.com/nighttware/aildb-desktop/releases' },
            ],
          },
        ],
        sidebar: { '/pt/docs/': sidebarPt() },
        outline: { label: 'Nesta página', level: [2, 3] },
        docFooter: { prev: 'Anterior', next: 'Próxima' },
        returnToTopLabel: 'Voltar ao topo',
        sidebarMenuLabel: 'Menu',
        darkModeSwitchLabel: 'Aparência',
        langMenuLabel: 'Idioma',
      },
    },
    es: {
      label: 'Español',
      lang: 'es-ES',
      link: '/es/',
      description: 'aildb es una base de datos vectorial local en un solo archivo portátil: búsqueda semántica y RAG en carpetas, documentos, imágenes, grabaciones y videos, sin servidor.',
      themeConfig: {
        nav: [
          { text: 'Documentación', link: '/es/docs/getting-started/', activeMatch: '/es/docs/' },
          { text: 'Descarga', link: '/es/#downloads' },
          { text: 'MCP', link: '/es/docs/guides/mcp-integration' },
          {
            text: 'Repositorios',
            items: [
              { text: 'aildb (Motor, CLI, MCP, Rust)', link: 'https://github.com/nighttware/aildb' },
              { text: 'aildb-desktop (App e Instalador)', link: 'https://github.com/nighttware/aildb-desktop' },
              { text: 'Releases Desktop', link: 'https://github.com/nighttware/aildb-desktop/releases' },
            ],
          },
        ],
        sidebar: { '/es/docs/': sidebarEs() },
        outline: { label: 'En esta página', level: [2, 3] },
        docFooter: { prev: 'Anterior', next: 'Siguiente' },
        returnToTopLabel: 'Volver arriba',
        sidebarMenuLabel: 'Menú',
        darkModeSwitchLabel: 'Apariencia',
        langMenuLabel: 'Idioma',
      },
    },
  },

  themeConfig: {
    // Decorative beside siteTitle inside the same link: empty alt avoids
    // reading the name twice, and explicit dimensions avoid layout shifts.
    logo: {
      light: { src: '/mark-light.svg', width: 26, height: 26 },
      dark: { src: '/mark-dark.svg', width: 26, height: 26 },
      alt: '',
    } as any,
    siteTitle: 'aildb',
    socialLinks: [
      { icon: 'github', link: 'https://github.com/nighttware/aildb-desktop' },
    ],
    search: {
      provider: 'local',
      options: {
        locales: {
          pt: {
            translations: {
              button: { buttonText: 'Buscar', buttonAriaLabel: 'Buscar na documentação' },
              modal: {
                noResultsText: 'Nenhum resultado para',
                resetButtonTitle: 'Limpar busca',
                footer: { selectText: 'selecionar', navigateText: 'navegar', closeText: 'fechar' },
              },
            },
          },
          es: {
            translations: {
              button: { buttonText: 'Buscar', buttonAriaLabel: 'Buscar en la documentación' },
              modal: {
                noResultsText: 'Sin resultados para',
                resetButtonTitle: 'Limpiar búsqueda',
                footer: { selectText: 'seleccionar', navigateText: 'navegar', closeText: 'cerrar' },
              },
            },
          },
        },
      },
    },
  },
})
