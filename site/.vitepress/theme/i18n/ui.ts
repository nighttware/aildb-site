export type LocaleKey = 'en' | 'pt' | 'es'

export interface UiStrings {
  badge: string
  heroTitle: string
  heroSubtitle: string
  downloadFor: string
  downloadGeneric: string
  readDocs: string
  otherDownloads: string
  switchArchPrefix: string
  includesNote: string
  showcaseLabel: string
  showcaseTabs: {
    id: 'search' | 'index' | 'browser' | 'build' | 'mcp'
    label: string
    caption: string
  }[]
  featuresHeading: string
  featuresSubtitle: string
  features: {
    icon: string
    title: string
    body: string
  }[]
  quickstartHeading: string
  quickstartSubtitle: string
  quickstartTabs: {
    id: string
    label: string
    note: string
    code: string
  }[]
  copy: string
  copied: string
  perfBadge: string
  perfHeading: string
  perfSubtitle: string
  perfStats: { value: string; label: string; detail: string }[]
  perfFootnote: string
  perfLink: string
  downloadsHeading: string
  downloadsSubtitle: string
  versionLabel: string
  latestTag: string
  allReleasesLink: string
  detectedBadge: string
  downloadBtn: string
  sha256Label: string
  verifyLabel: string
  cudaNote: string
  offlineToggle: string
  cudaHeading: string
  cudaDesc: string
  cliOnlyHeading: string
  cliOnlyDesc: string
  cliOnlyLink: string
  desktopName: string
  engineName: string
  installsEngine: string
  linuxHint: string
  windowsHint: string
  macosHint: string
  ecosystemHeading: string
  ecosystemSubtitle: string
  engineRepoTitle: string
  engineRepoDesc: string
  desktopRepoTitle: string
  desktopRepoDesc: string
  viewOnGithub: string
  startBuilding: string
  docsPath: string
  installDocsPath: string
  perfDocsPath: string
  mcpDocsPath: string
  formatDocsPath: string
}

export const UI_STRINGS: Record<LocaleKey, UiStrings> = {
  en: {
    badge: 'Local · Portable · Apache-2.0',
    heroTitle: 'One portable file. Zero daemons. Local vector search.',
    heroSubtitle:
      'aildb indexes folders of text, documents, pictures, recordings and videos, and your own vectors, into a single crash-safe .aildb file, for local semantic search and retrieval-augmented generation (RAG), with embeddings and speech recognition built right into the binary. It is available as a desktop app, a command-line tool, an MCP server, and a Rust library.',
    downloadFor: 'Download for',
    downloadGeneric: 'Download Installer',
    readDocs: 'Read the Docs',
    otherDownloads: 'Other platforms & versions',
    switchArchPrefix: 'Using',
    includesNote: 'Includes aildb-desktop, the aildb CLI & MCP server, GPU detection, and optional download of the models: texts, pictures and videos, speech.',
    showcaseLabel: 'Desktop Application',
    showcaseTabs: [
      {
        id: 'search',
        label: 'Search',
        caption: 'Ask folders in natural language or query vector files. Click any hit to preview it: text, a picture, the cells of a sheet, or the frame of a video scene.',
      },
      {
        id: 'index',
        label: 'Index',
        caption: 'Configure GGUF models, the projector of a model of images, a speech model, prefixes, chunk limits, groups, and int8 quantization with live progress and resumable Stop.',
      },
      {
        id: 'browser',
        label: 'Browser',
        caption: 'Run full CRC-32 file integrity checks, inspect segment statistics, and page through every stored record.',
      },
      {
        id: 'build',
        label: 'Build',
        caption: 'Compile portable .aildb indexes directly from JSON Lines records and optional binary32 vector files.',
      },
      {
        id: 'mcp',
        label: 'MCP',
        caption: 'One-click snippets to connect your indexed directory to Claude Code, Codex, or any MCP client.',
      },
    ],
    featuresHeading: 'Engineered for local-first developers',
    featuresSubtitle:
      'No Docker stack to babysit, no background service eating RAM, and no cloud API keys required.',
    features: [
      {
        icon: 'database',
        title: 'One portable .aildb file',
        body: 'Vectors, metadata, text chunks, the original files, and the manifest live in a single append-only file verified by CRC-32 checksums. Copy it anywhere.',
      },
      {
        icon: 'layers',
        title: 'Built-in llama.cpp engine',
        body: 'Computes embeddings of texts and pictures locally from GGUF model files with CPU, Vulkan, CUDA, or Apple Metal acceleration, and hears speech with whisper.cpp.',
      },
      {
        icon: 'folder',
        title: 'Git-aware directory indexing',
        body: 'Tracks text, PDF, Excel and Word files, pictures, recordings and videos incrementally via SHA-256, respects .gitignore, and refreshes automatically before each search.',
      },
      {
        icon: 'plug',
        title: 'Native MCP server',
        body: 'Expose any codebase or document folder to Claude Code, Codex, or other AI agents over stdio while keeping the model warm: local retrieval for RAG, each passage with its source.',
      },
      {
        icon: 'search',
        title: 'Exact & tunable vector search',
        body: 'Memory-mapped scans with int8 pruning and IVF groups deliver exact results in milliseconds or sub-2ms recall-tuned search.',
      },
      {
        icon: 'terminal',
        title: 'Desktop, CLI & Rust crate',
        body: 'The iced desktop client and the aildb CLI share the exact same Rust engine and file format with zero server overhead.',
      },
    ],
    quickstartHeading: 'Start in under a minute',
    quickstartSubtitle: 'Use the same portable index file from your terminal, your AI coding agent, or your Rust code.',
    quickstartTabs: [
      {
        id: 'cli',
        label: 'Directory Search',
        note: 'Index once with a GGUF model; future searches refresh changed files automatically.',
        code: `# 1. Index a directory (stores model path & prefixes inside .aildb)
aildb index ~/src/project \\
  -m ~/.local/share/aildb/models/nomic-embed-text-v1.5.Q4_K_M.gguf \\
  --document-prefix "search_document: " \\
  --query-prefix "search_query: "

# 2. Search in plain words with metadata filters
aildb search ~/src/project \\
  --text "what happens when a build is interrupted" \\
  -f "language=rust" -k 5 --data`,
      },
      {
        id: 'mcp',
        label: 'MCP for AI Agents',
        note: 'Connect an indexed directory directly to Claude Code or Codex — no daemon needed.',
        code: `# Claude Code
claude mcp add aildb -- aildb mcp -d /path/to/repository

# Codex (~/.codex/config.toml)
[mcp_servers.aildb]
command = "aildb"
args = ["mcp", "-d", "/path/to/repository"]`,
      },
      {
        id: 'vectors',
        label: 'Custom Vectors',
        note: 'Build compact indexes from your own JSONL records with exact int8 & group pruning.',
        code: `printf '%s\\n' \\
  '{"name":"east","vector":[1,0],"fields":{"kind":"wind","n":1},"data":"the east wind"}' \\
  '{"name":"north","vector":[0,1],"fields":{"kind":"wind","n":2}}' \\
  '{"name":"north-east","vector":[1,1],"fields":{"kind":"point","n":3}}' > records.jsonl

aildb build index.aildb -r records.jsonl --int8 -g
aildb search index.aildb -x 2,1 -f 'kind=wind' -k 2 --data`,
      },
      {
        id: 'rust',
        label: 'Rust Library',
        note: 'Embed aildb directly inside any Rust 2024 application.',
        code: `use aildb::search::{self, Query, filter::Filter};
use aildb::store::Index;

let index = Index::open("index.aildb".as_ref())?;
let filters = vec![Filter::parse("kind=wind")?];
let hits = search::search(&index, &Query {
    vector: &[2.0, 1.0],
    limit: 5,
    filters: &filters,
    integers: true,
    probes: None,
    recall: None,
    threads: 0,
})?;`,
      },
    ],
    copy: 'Copy',
    copied: 'Copied',
    perfBadge: 'Measured Benchmarks',
    perfHeading: 'Fast on disk. Predictable in memory.',
    perfSubtitle:
      'Memory-mapped reads with 8-bit integer pruning and IVF groups keep exact search snappy even at one million 768-dimensional vectors.',
    perfStats: [
      { value: '1.16 ms', label: '1M vectors (p50)', detail: '768-dim · int8 + groups · recall 0.95' },
      { value: '29.81 ms', label: '1M vectors exact (p50)', detail: '768-dim · int8 + groups · 100% exact' },
      { value: '3.45 ms', label: '100k vectors exact (p50)', detail: '768-dim · int8 + groups · 100% exact' },
      { value: '0.54 ms', label: '10k vectors exact (p50)', detail: '768-dim · int8 + groups · 100% exact' },
    ],
    perfFootnote:
      'Measured via make bench on 2026-12-06 (revision f68a310, rustc 1.99.0, Intel Core i7-12700H 20 threads, 61 GB RAM, Linux, cosine, 200 warm queries).',
    perfLink: 'Explore full benchmarks & tuning',
    downloadsHeading: 'Download aildb',
    downloadsSubtitle:
      'The guided installer installs both aildb-desktop and the aildb CLI/MCP binary in your user directory — no admin rights required.',
    versionLabel: 'Version',
    latestTag: 'Latest',
    allReleasesLink: 'All GitHub releases',
    detectedBadge: 'Detected',
    downloadBtn: 'Download',
    sha256Label: 'SHA-256',
    verifyLabel: 'Verify checksum',
    cudaNote: '* NVIDIA CUDA payload is automatically offered and downloaded on demand by the installer when a supported GPU is detected.',
    offlineToggle: 'Offline CUDA payloads',
    cudaHeading: 'Offline NVIDIA CUDA Payloads',
    cudaDesc: 'Pass --payload FILE --variant cuda to aildb-installer for air-gapped or offline CUDA installations.',
    cliOnlyHeading: 'Command line & MCP server alone (without the desktop)',
    cliOnlyDesc: 'The aildb executable for a server, a container or CI: one archive, no installer. Its version is that of the engine, which is numbered apart from the desktop.',
    cliOnlyLink: 'All engine releases',
    desktopName: 'aildb-desktop',
    engineName: 'aildb',
    installsEngine: 'installs the engine',
    linuxHint: 'Extract the archive and run ./aildb-installer',
    windowsHint: 'Run the .exe to launch the guided setup wizard',
    macosHint: 'Open the .dmg and launch Install aildb.app',
    ecosystemHeading: 'Two focused repositories. One shared engine.',
    ecosystemSubtitle: 'aildb keeps the storage & embedding engine decoupled from the graphical client.',
    engineRepoTitle: 'nighttware/aildb',
    engineRepoDesc: 'Core Rust library, single-file binary format, llama.cpp embedding engine, CLI, MCP server, and Containerfile.',
    desktopRepoTitle: 'nighttware/aildb-desktop',
    desktopRepoDesc: 'Cross-platform iced desktop application, multi-platform GPU-aware installer, and this documentation site.',
    viewOnGithub: 'View on GitHub',
    startBuilding: 'Get Started Guide',
    docsPath: '/docs/getting-started/',
    installDocsPath: '/docs/getting-started/installation',
    perfDocsPath: '/docs/advanced/performance',
    mcpDocsPath: '/docs/guides/mcp-integration',
    formatDocsPath: '/docs/advanced/format-durability',
  },

  pt: {
    badge: 'Local · Portátil · Apache-2.0',
    heroTitle: 'Um arquivo portátil. Zero daemons. Busca vetorial local.',
    heroSubtitle:
      'O aildb indexa pastas contendo textos, documentos, imagens, gravações e vídeos, e também vetores personalizados, em um único arquivo .aildb resistente a falhas, para busca semântica local e RAG (geração aumentada por recuperação), com embeddings e reconhecimento de fala integrados diretamente ao binário. Está disponível como aplicativo desktop, linha de comando (CLI), servidor MCP e biblioteca Rust.',
    downloadFor: 'Baixar para',
    downloadGeneric: 'Baixar Instalador',
    readDocs: 'Ler Documentação',
    otherDownloads: 'Outras plataformas e versões',
    switchArchPrefix: 'Usando',
    includesNote: 'Inclui o aildb-desktop, a CLI e servidor MCP aildb, detecção de GPU e download opcional dos modelos: textos, imagens e vídeos, fala.',
    showcaseLabel: 'Aplicativo Desktop',
    showcaseTabs: [
      {
        id: 'search',
        label: 'Search',
        caption: 'Busque pastas em linguagem natural ou consulte arquivos vetoriais. Clique em qualquer resultado para ver o preview: texto, imagem, células de uma planilha ou o quadro de uma cena de vídeo.',
      },
      {
        id: 'index',
        label: 'Index',
        caption: 'Configure modelos GGUF, o projetor de um modelo de imagens, um modelo de fala, prefixos, limites de chunk, grupos e quantização int8 com progresso ao vivo e pausa segura.',
      },
      {
        id: 'browser',
        label: 'Browser',
        caption: 'Execute verificação completa de integridade CRC-32, veja estatísticas de segmentos e navegue por todos os registros.',
      },
      {
        id: 'build',
        label: 'Build',
        caption: 'Compile arquivos .aildb portáteis diretamente de registros JSON Lines e arquivos opcionais de vetores binary32.',
      },
      {
        id: 'mcp',
        label: 'MCP',
        caption: 'Comandos prontos para copiar e conectar seu diretório indexado ao Claude Code, Codex ou qualquer cliente MCP.',
      },
    ],
    featuresHeading: 'Feito para desenvolvedores local-first',
    featuresSubtitle:
      'Sem pilhas Docker para manter, sem serviço em segundo plano consumindo RAM e sem chaves de API na nuvem.',
    features: [
      {
        icon: 'database',
        title: 'Um único arquivo .aildb',
        body: 'Vetores, metadados, trechos de texto, os arquivos originais e o manifesto ficam em um arquivo append-only verificado por CRC-32. Copie para qualquer máquina.',
      },
      {
        icon: 'layers',
        title: 'Motor llama.cpp embutido',
        body: 'Calcula embeddings de textos e imagens localmente a partir de arquivos GGUF com aceleração por CPU, Vulkan, CUDA ou Apple Metal, e ouve a fala com whisper.cpp.',
      },
      {
        icon: 'folder',
        title: 'Indexação integrada ao Git',
        body: 'Acompanha textos, PDF, Excel e Word, imagens, gravações e vídeos incrementalmente via SHA-256, respeita .gitignore e atualiza automaticamente antes da busca.',
      },
      {
        icon: 'plug',
        title: 'Servidor MCP nativo',
        body: 'Exponha qualquer repositório ou pasta de documentos para Claude Code, Codex ou agentes de IA via stdio mantendo o modelo carregado: recuperação local para RAG, cada trecho com a sua fonte.',
      },
      {
        icon: 'search',
        title: 'Busca exata e ajustável',
        body: 'Leitura via mmap com poda int8 e grupos IVF entrega resultados exatos em milissegundos ou busca com recall abaixo de 2 ms.',
      },
      {
        icon: 'terminal',
        title: 'Desktop, CLI e crate Rust',
        body: 'O cliente desktop em iced e a CLI aildb compartilham exatamente o mesmo motor Rust e o mesmo formato de arquivo.',
      },
    ],
    quickstartHeading: 'Comece em menos de um minuto',
    quickstartSubtitle: 'Use o mesmo arquivo de índice portátil no terminal, no seu agente de IA ou no código Rust.',
    quickstartTabs: [
      {
        id: 'cli',
        label: 'Busca em Diretório',
        note: 'Indexe uma vez com um modelo GGUF; buscas futuras atualizam arquivos modificados automaticamente.',
        code: `# 1. Indexe um diretório (salva modelo e prefixos dentro do .aildb)
aildb index ~/src/project \\
  -m ~/.local/share/aildb/models/nomic-embed-text-v1.5.Q4_K_M.gguf \\
  --document-prefix "search_document: " \\
  --query-prefix "search_query: "

# 2. Busque em palavras com filtros de metadados
aildb search ~/src/project \\
  --text "what happens when a build is interrupted" \\
  -f "language=rust" -k 5 --data`,
      },
      {
        id: 'mcp',
        label: 'MCP para Agentes de IA',
        note: 'Conecte um diretório indexado diretamente ao Claude Code ou Codex — sem daemon.',
        code: `# Claude Code
claude mcp add aildb -- aildb mcp -d /caminho/para/repositorio

# Codex (~/.codex/config.toml)
[mcp_servers.aildb]
command = "aildb"
args = ["mcp", "-d", "/caminho/para/repositorio"]`,
      },
      {
        id: 'vectors',
        label: 'Vetores Customizados',
        note: 'Construa índices compactos com seus próprios registros JSONL usando int8 e grupos.',
        code: `printf '%s\\n' \\
  '{"name":"east","vector":[1,0],"fields":{"kind":"wind","n":1},"data":"the east wind"}' \\
  '{"name":"north","vector":[0,1],"fields":{"kind":"wind","n":2}}' \\
  '{"name":"north-east","vector":[1,1],"fields":{"kind":"point","n":3}}' > records.jsonl

aildb build index.aildb -r records.jsonl --int8 -g
aildb search index.aildb -x 2,1 -f 'kind=wind' -k 2 --data`,
      },
      {
        id: 'rust',
        label: 'Biblioteca Rust',
        note: 'Embuta o aildb diretamente em qualquer aplicação Rust 2024.',
        code: `use aildb::search::{self, Query, filter::Filter};
use aildb::store::Index;

let index = Index::open("index.aildb".as_ref())?;
let filters = vec![Filter::parse("kind=wind")?];
let hits = search::search(&index, &Query {
    vector: &[2.0, 1.0],
    limit: 5,
    filters: &filters,
    integers: true,
    probes: None,
    recall: None,
    threads: 0,
})?;`,
      },
    ],
    copy: 'Copiar',
    copied: 'Copiado',
    perfBadge: 'Benchmarks Medidos',
    perfHeading: 'Rápido no disco. Previsível na memória.',
    perfSubtitle:
      'Leitura mapeada em memória com poda por inteiros de 8 bits e grupos IVF mantém a busca exata ágil mesmo com 1 milhão de vetores de 768 dimensões.',
    perfStats: [
      { value: '1,16 ms', label: '1M vetores (p50)', detail: '768-dim · int8 + grupos · recall 0.95' },
      { value: '29,81 ms', label: '1M vetores exato (p50)', detail: '768-dim · int8 + grupos · 100% exato' },
      { value: '3,45 ms', label: '100k vetores exato (p50)', detail: '768-dim · int8 + grupos · 100% exato' },
      { value: '0,54 ms', label: '10k vetores exato (p50)', detail: '768-dim · int8 + grupos · 100% exato' },
    ],
    perfFootnote:
      'Medido via make bench em 2026-12-06 (revisão f68a310, rustc 1.99.0, Intel Core i7-12700H 20 threads, 61 GB RAM, Linux, cosine, 200 consultas warm).',
    perfLink: 'Ver benchmarks completos e otimização',
    downloadsHeading: 'Baixar o aildb',
    downloadsSubtitle:
      'O instalador guiado instala tanto o aildb-desktop quanto o binário CLI/MCP aildb na pasta do usuário — sem precisar de administrador.',
    versionLabel: 'Versão',
    latestTag: 'Mais recente',
    allReleasesLink: 'Todas as releases no GitHub',
    detectedBadge: 'Detectado',
    downloadBtn: 'Baixar',
    sha256Label: 'SHA-256',
    verifyLabel: 'Verificar checksum',
    cudaNote: '* O payload NVIDIA CUDA é oferecido e baixado sob demanda pelo instalador quando uma GPU compatível é detectada.',
    offlineToggle: 'Payloads CUDA offline',
    cudaHeading: 'Payloads NVIDIA CUDA Offline',
    cudaDesc: 'Passe --payload ARQUIVO --variant cuda para o aildb-installer em instalações sem internet.',
    cliOnlyHeading: 'Linha de comando e servidor MCP avulsos (sem o desktop)',
    cliOnlyDesc: 'O executável aildb para um servidor, um contêiner ou CI: um arquivo, sem instalador. Sua versão é a do motor, numerada à parte da versão do desktop.',
    cliOnlyLink: 'Todas as releases do motor',
    desktopName: 'aildb-desktop',
    engineName: 'aildb',
    installsEngine: 'instala o motor',
    linuxHint: 'Extraia o arquivo e execute ./aildb-installer',
    windowsHint: 'Execute o .exe para abrir o assistente de instalação',
    macosHint: 'Abra o .dmg e execute Install aildb.app',
    ecosystemHeading: 'Dois repositórios focados. Um motor compartilhado.',
    ecosystemSubtitle: 'O aildb mantém o motor de armazenamento e embeddings desacoplado da interface gráfica.',
    engineRepoTitle: 'nighttware/aildb',
    engineRepoDesc: 'Biblioteca Rust, formato binário de arquivo único, motor llama.cpp, CLI, servidor MCP e Containerfile.',
    desktopRepoTitle: 'nighttware/aildb-desktop',
    desktopRepoDesc: 'Aplicativo desktop em iced, instalador multiplataforma com detecção de GPU e este portal de documentação.',
    viewOnGithub: 'Ver no GitHub',
    startBuilding: 'Guia Primeiros Passos',
    docsPath: '/pt/docs/getting-started/',
    installDocsPath: '/pt/docs/getting-started/installation',
    perfDocsPath: '/pt/docs/advanced/performance',
    mcpDocsPath: '/pt/docs/guides/mcp-integration',
    formatDocsPath: '/pt/docs/advanced/format-durability',
  },

  es: {
    badge: 'Local · Portátil · Apache-2.0',
    heroTitle: 'Un archivo portátil. Cero daemons. Búsqueda vectorial local.',
    heroSubtitle:
      'aildb indexa carpetas con textos, documentos, imágenes, grabaciones y videos, y también vectores personalizados, en un solo archivo .aildb tolerante a fallos, para búsqueda semántica local y RAG (generación aumentada por recuperación), con embeddings y reconocimiento de voz integrados directamente en el binario. Está disponible como aplicación de escritorio, línea de comandos (CLI), servidor MCP y librería Rust.',
    downloadFor: 'Descargar para',
    downloadGeneric: 'Descargar Instalador',
    readDocs: 'Leer Documentación',
    otherDownloads: 'Otras plataformas y versiones',
    switchArchPrefix: 'Usando',
    includesNote: 'Incluye aildb-desktop, la CLI y servidor MCP aildb, detección de GPU y descarga opcional de los modelos: textos, imágenes y videos, voz.',
    showcaseLabel: 'Aplicación de Escritorio',
    showcaseTabs: [
      {
        id: 'search',
        label: 'Search',
        caption: 'Consulta carpetas en lenguaje natural o busca archivos vectoriales. Haz clic en cualquier resultado para previsualizarlo: texto, imagen, celdas de una hoja o el fotograma de una escena de video.',
      },
      {
        id: 'index',
        label: 'Index',
        caption: 'Configura modelos GGUF, el proyector de un modelo de imágenes, un modelo de voz, prefijos, límites de fragmentación, grupos y cuantización int8 con progreso en vivo y pausa segura.',
      },
      {
        id: 'browser',
        label: 'Browser',
        caption: 'Ejecuta comprobaciones completas de integridad CRC-32, revisa estadísticas de segmentos y recorre todos los registros.',
      },
      {
        id: 'build',
        label: 'Build',
        caption: 'Compila índices .aildb portátiles directamente desde registros JSON Lines y archivos opcionales de vectores binary32.',
      },
      {
        id: 'mcp',
        label: 'MCP',
        caption: 'Fragmentos listos para copiar y conectar tu directorio indexado a Claude Code, Codex o cualquier cliente MCP.',
      },
    ],
    featuresHeading: 'Diseñado para desarrolladores local-first',
    featuresSubtitle:
      'Sin pilas Docker que administrar, sin servicios en segundo plano consumiendo RAM y sin claves API en la nube.',
    features: [
      {
        icon: 'database',
        title: 'Un único archivo .aildb',
        body: 'Vectores, metadatos, fragmentos de texto, los archivos originales y el manifiesto viven en un archivo append-only verificado por CRC-32. Cópialo donde quieras.',
      },
      {
        icon: 'layers',
        title: 'Motor llama.cpp integrado',
        body: 'Calcula embeddings de textos e imágenes localmente desde archivos GGUF con aceleración por CPU, Vulkan, CUDA o Apple Metal, y escucha la voz con whisper.cpp.',
      },
      {
        icon: 'folder',
        title: 'Indexación integrada con Git',
        body: 'Rastrea textos, PDF, Excel y Word, imágenes, grabaciones y videos de forma incremental con SHA-256, respeta .gitignore y se actualiza automáticamente antes de cada búsqueda.',
      },
      {
        icon: 'plug',
        title: 'Servidor MCP nativo',
        body: 'Conecta cualquier repositorio o carpeta de documentos a Claude Code, Codex u otros agentes de IA vía stdio manteniendo el modelo cargado: recuperación local para RAG, cada pasaje con su fuente.',
      },
      {
        icon: 'search',
        title: 'Búsqueda exacta y ajustable',
        body: 'Lecturas mmap con poda int8 y grupos IVF ofrecen resultados exactos en milisegundos o búsqueda con recall en menos de 2 ms.',
      },
      {
        icon: 'terminal',
        title: 'Escritorio, CLI y crate Rust',
        body: 'La app de escritorio en iced y la CLI aildb comparten exactamente el mismo motor Rust y el mismo formato de archivo.',
      },
    ],
    quickstartHeading: 'Empieza en menos de un minuto',
    quickstartSubtitle: 'Usa el mismo archivo de índice portátil desde tu terminal, tu agente de IA o tu código Rust.',
    quickstartTabs: [
      {
        id: 'cli',
        label: 'Búsqueda en Carpeta',
        note: 'Indexa una vez con un modelo GGUF; las búsquedas futuras actualizan los archivos modificados automáticamente.',
        code: `# 1. Indexa un directorio (guarda modelo y prefijos dentro de .aildb)
aildb index ~/src/project \\
  -m ~/.local/share/aildb/models/nomic-embed-text-v1.5.Q4_K_M.gguf \\
  --document-prefix "search_document: " \\
  --query-prefix "search_query: "

# 2. Busca con palabras y filtros de metadatos
aildb search ~/src/project \\
  --text "what happens when a build is interrupted" \\
  -f "language=rust" -k 5 --data`,
      },
      {
        id: 'mcp',
        label: 'MCP para Agentes IA',
        note: 'Conecta un directorio indexado directamente a Claude Code o Codex — sin daemons.',
        code: `# Claude Code
claude mcp add aildb -- aildb mcp -d /ruta/al/repositorio

# Codex (~/.codex/config.toml)
[mcp_servers.aildb]
command = "aildb"
args = ["mcp", "-d", "/ruta/al/repositorio"]`,
      },
      {
        id: 'vectors',
        label: 'Vectores Propios',
        note: 'Compila índices compactos desde tus propios registros JSONL con poda int8 y grupos.',
        code: `printf '%s\\n' \\
  '{"name":"east","vector":[1,0],"fields":{"kind":"wind","n":1},"data":"the east wind"}' \\
  '{"name":"north","vector":[0,1],"fields":{"kind":"wind","n":2}}' \\
  '{"name":"north-east","vector":[1,1],"fields":{"kind":"point","n":3}}' > records.jsonl

aildb build index.aildb -r records.jsonl --int8 -g
aildb search index.aildb -x 2,1 -f 'kind=wind' -k 2 --data`,
      },
      {
        id: 'rust',
        label: 'Librería Rust',
        note: 'Integra aildb directamente dentro de cualquier aplicación Rust 2024.',
        code: `use aildb::search::{self, Query, filter::Filter};
use aildb::store::Index;

let index = Index::open("index.aildb".as_ref())?;
let filters = vec![Filter::parse("kind=wind")?];
let hits = search::search(&index, &Query {
    vector: &[2.0, 1.0],
    limit: 5,
    filters: &filters,
    integers: true,
    probes: None,
    recall: None,
    threads: 0,
})?;`,
      },
    ],
    copy: 'Copiar',
    copied: 'Copiado',
    perfBadge: 'Benchmarks Medidos',
    perfHeading: 'Rápido en disco. Predecible en memoria.',
    perfSubtitle:
      'Lecturas mapeadas en memoria con poda int8 y grupos IVF mantienen las búsquedas exactas ágiles incluso con un millón de vectores de 768 dimensiones.',
    perfStats: [
      { value: '1.16 ms', label: '1M vectores (p50)', detail: '768-dim · int8 + grupos · recall 0.95' },
      { value: '29.81 ms', label: '1M vectores exacto (p50)', detail: '768-dim · int8 + grupos · 100% exacto' },
      { value: '3.45 ms', label: '100k vectores exacto (p50)', detail: '768-dim · int8 + grupos · 100% exacto' },
      { value: '0.54 ms', label: '10k vectores exacto (p50)', detail: '768-dim · int8 + grupos · 100% exacto' },
    ],
    perfFootnote:
      'Medido mediante make bench el 2026-12-06 (revisión f68a310, rustc 1.99.0, Intel Core i7-12700H 20 hilos, 61 GB RAM, Linux, cosine, 200 consultas warm).',
    perfLink: 'Ver benchmarks completos y ajustes',
    downloadsHeading: 'Descargar aildb',
    downloadsSubtitle:
      'El instalador guiado instala tanto aildb-desktop como el binario CLI/MCP aildb en tu carpeta de usuario — sin permisos de administrador.',
    versionLabel: 'Versión',
    latestTag: 'Última',
    allReleasesLink: 'Todas las releases en GitHub',
    detectedBadge: 'Detectado',
    downloadBtn: 'Descargar',
    sha256Label: 'SHA-256',
    verifyLabel: 'Verificar checksum',
    cudaNote: '* El paquete NVIDIA CUDA se ofrece y descarga bajo demanda desde el instalador cuando se detecta una GPU compatible.',
    offlineToggle: 'Paquetes CUDA offline',
    cudaHeading: 'Paquetes NVIDIA CUDA Offline',
    cudaDesc: 'Pasa --payload ARCHIVO --variant cuda a aildb-installer para instalaciones sin conexión.',
    cliOnlyHeading: 'Línea de comandos y servidor MCP por separado (sin el escritorio)',
    cliOnlyDesc: 'El ejecutable aildb para un servidor, un contenedor o CI: un archivo, sin instalador. Su versión es la del motor, numerada aparte de la del escritorio.',
    cliOnlyLink: 'Todas las releases del motor',
    desktopName: 'aildb-desktop',
    engineName: 'aildb',
    installsEngine: 'instala el motor',
    linuxHint: 'Extrae el archivo y ejecuta ./aildb-installer',
    windowsHint: 'Ejecuta el .exe para iniciar el asistente de instalación',
    macosHint: 'Abre el .dmg y ejecuta Install aildb.app',
    ecosystemHeading: 'Dos repositorios enfocados. Un motor compartido.',
    ecosystemSubtitle: 'aildb mantiene el motor de almacenamiento y embeddings desacoplado del cliente gráfico.',
    engineRepoTitle: 'nighttware/aildb',
    engineRepoDesc: 'Librería Rust, formato binario de archivo único, motor llama.cpp, CLI, servidor MCP y Containerfile.',
    desktopRepoTitle: 'nighttware/aildb-desktop',
    desktopRepoDesc: 'Aplicación de escritorio en iced, instalador multiplataforma con detección de GPU y este portal de documentación.',
    viewOnGithub: 'Ver en GitHub',
    startBuilding: 'Guía de Primeros Pasos',
    docsPath: '/es/docs/getting-started/',
    installDocsPath: '/es/docs/getting-started/installation',
    perfDocsPath: '/es/docs/advanced/performance',
    mcpDocsPath: '/es/docs/guides/mcp-integration',
    formatDocsPath: '/es/docs/advanced/format-durability',
  },
}

export function getLocaleKey(lang: string): LocaleKey {
  const lower = (lang || '').toLowerCase()
  if (lower.startsWith('pt')) return 'pt'
  if (lower.startsWith('es')) return 'es'
  return 'en'
}
