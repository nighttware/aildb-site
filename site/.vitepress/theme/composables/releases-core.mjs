// Pure ESM module for OS/architecture detection and GitHub release asset parsing.
// Shared between the VitePress Vue composables and Node unit tests.

export const REPO_DESKTOP = 'nighttware/aildb-desktop'
export const REPO_ENGINE = 'nighttware/aildb'
export const RELEASES_API = `https://api.github.com/repos/${REPO_DESKTOP}/releases?per_page=20`
export const RELEASES_PAGE = `https://github.com/${REPO_DESKTOP}/releases`
export const ENGINE_RELEASES_PAGE = `https://github.com/${REPO_ENGINE}/releases`
export const ENGINE_RELEASES_API = `https://api.github.com/repos/${REPO_ENGINE}/releases?per_page=20`

// The version of the engine that an installer of aildb-desktop installs:
// the tag of aildb that the Cargo.toml of that version names (AGENTS.md
// and docs/install.md of aildb-desktop).
export const ENGINE_OF_DESKTOP = {
  '0.1.0': '0.3.0',
  '0.1.1': '0.3.1',
  '0.1.2': '0.3.2',
  '0.2.0': '0.4.0',
  '0.3.0': '0.4.1',
  '0.3.1': '0.4.1',
  '0.3.2': '0.5.0',
}

/** The version of the engine in a release of aildb-desktop, or '' when it is not known. */
export function engineOfDesktop(version) {
  return ENGINE_OF_DESKTOP[String(version || '').replace(/^v/, '')] || ''
}

export const PLATFORM_ORDER = [
  'linux-x86_64',
  'linux-aarch64',
  'windows-x86_64',
  'macos-aarch64',
  'macos-x86_64',
]

export const PLATFORM_META = {
  'linux-x86_64': {
    id: 'linux-x86_64',
    os: 'linux',
    arch: 'x86_64',
    shortLabel: 'Linux (x86_64)',
    archLabel: 'x86_64',
    ext: '.tar.gz',
    backends: ['CPU', 'Vulkan', 'CUDA*'],
    verifyCmd: (name) => `sha256sum -c ${name}.sha256`,
    installHintKey: 'linuxHint',
  },
  'linux-aarch64': {
    id: 'linux-aarch64',
    os: 'linux',
    arch: 'aarch64',
    shortLabel: 'Linux (ARM64)',
    archLabel: 'ARM64',
    ext: '.tar.gz',
    backends: ['CPU', 'Vulkan'],
    verifyCmd: (name) => `sha256sum -c ${name}.sha256`,
    installHintKey: 'linuxHint',
  },
  'windows-x86_64': {
    id: 'windows-x86_64',
    os: 'windows',
    arch: 'x86_64',
    shortLabel: 'Windows (x86_64)',
    archLabel: 'x86_64',
    ext: '.msi',
    backends: ['CPU', 'Vulkan', 'CUDA*'],
    verifyCmd: (name) => `Get-FileHash .\\${name} -Algorithm SHA256`,
    installHintKey: 'windowsHint',
  },
  'macos-aarch64': {
    id: 'macos-aarch64',
    os: 'macos',
    arch: 'aarch64',
    shortLabel: 'macOS (Apple Silicon)',
    archLabel: 'Apple Silicon',
    ext: '.dmg',
    backends: ['Metal'],
    verifyCmd: (name) => `shasum -a 256 -c ${name}.sha256`,
    installHintKey: 'macosHint',
  },
  'macos-x86_64': {
    id: 'macos-x86_64',
    os: 'macos',
    arch: 'x86_64',
    shortLabel: 'macOS (Intel)',
    archLabel: 'Intel x86_64',
    ext: '.dmg',
    backends: ['CPU'],
    verifyCmd: (name) => `shasum -a 256 -c ${name}.sha256`,
    installHintKey: 'macosHint',
  },
}

/**
 * Detect OS and CPU architecture from browser environment hints.
 * @param {object} env
 * @param {string} [env.userAgent]
 * @param {string} [env.platform]
 * @param {string} [env.uaPlatform] High-entropy UA-CH platform
 * @param {string} [env.uaArch] High-entropy UA-CH architecture
 * @param {string} [env.webglRenderer] Optional WebGL unmasked renderer string
 * @returns {{ platformId: string | null, os: string | null, archConfirmed: boolean, siblingId: string | null }}
 */
export function detectPlatformFromEnv(env = {}) {
  const ua = String(env.userAgent || '').toLowerCase()
  const plat = String(env.platform || '').toLowerCase()
  const uaPlatform = String(env.uaPlatform || '').toLowerCase()
  const uaArch = String(env.uaArch || '').toLowerCase()
  const renderer = String(env.webglRenderer || '').toLowerCase()

  // Ignore mobile OSes for desktop installer recommendation
  if (/android|iphone|ipad|ipod/.test(ua)) {
    return { platformId: null, os: 'mobile', archConfirmed: false, siblingId: null }
  }

  let os = null
  if (uaPlatform.includes('win') || ua.includes('windows') || plat.includes('win')) {
    os = 'windows'
  } else if (uaPlatform.includes('mac') || ua.includes('mac os') || ua.includes('macintosh') || plat.includes('mac')) {
    os = 'macos'
  } else if (uaPlatform.includes('linux') || ua.includes('linux') || plat.includes('linux') || ua.includes('x11')) {
    os = 'linux'
  }

  if (!os) {
    return { platformId: null, os: null, archConfirmed: false, siblingId: null }
  }

  if (os === 'windows') {
    return {
      platformId: 'windows-x86_64',
      os: 'windows',
      archConfirmed: true,
      siblingId: null,
    }
  }

  if (os === 'macos') {
    const isArmHint =
      uaArch === 'arm' ||
      uaArch === 'arm64' ||
      renderer.includes('apple m') ||
      renderer.includes('apple gpu')
    const isIntelHint =
      uaArch === 'x86' ||
      renderer.includes('intel') ||
      renderer.includes('amd') ||
      renderer.includes('radeon')

    if (isArmHint) {
      return {
        platformId: 'macos-aarch64',
        os: 'macos',
        archConfirmed: true,
        siblingId: 'macos-x86_64',
      }
    }
    if (isIntelHint) {
      return {
        platformId: 'macos-x86_64',
        os: 'macos',
        archConfirmed: true,
        siblingId: 'macos-aarch64',
      }
    }
    // Safari and Firefox mask Apple Silicon as Intel in navigator.userAgent;
    // default to Apple Silicon while showing a one-click Intel toggle.
    return {
      platformId: 'macos-aarch64',
      os: 'macos',
      archConfirmed: false,
      siblingId: 'macos-x86_64',
    }
  }

  // Linux
  const isLinuxArm =
    uaArch === 'arm' ||
    uaArch === 'arm64' ||
    ua.includes('aarch64') ||
    ua.includes('arm64') ||
    plat.includes('aarch64') ||
    plat.includes('arm')

  if (isLinuxArm) {
    return {
      platformId: 'linux-aarch64',
      os: 'linux',
      archConfirmed: true,
      siblingId: 'linux-x86_64',
    }
  }

  const isLinuxX86 =
    uaArch === 'x86' ||
    ua.includes('x86_64') ||
    ua.includes('amd64') ||
    plat.includes('x86_64')

  return {
    platformId: 'linux-x86_64',
    os: 'linux',
    archConfirmed: isLinuxX86,
    siblingId: 'linux-aarch64',
  }
}

const INSTALLER_RE = /^aildb-installer-(.+)-(x86_64|aarch64)-(linux\.tar\.gz|windows\.(?:msi|exe)|macos\.dmg)$/
const CUDA_PAYLOAD_RE = /^aildb-payload-(.+)-(x86_64|aarch64)-(linux|windows)-cuda\.tar\.gz$/

/**
 * Parse a GitHub Release API payload into structured installer and CUDA assets.
 * @param {object} raw
 */
export function parseRelease(raw) {
  const assets = Array.isArray(raw.assets) ? raw.assets : []
  const shaByName = new Map()

  for (const a of assets) {
    if (a && typeof a.name === 'string' && a.name.endsWith('.sha256')) {
      shaByName.set(a.name.slice(0, -7), a.browser_download_url || a.url)
    }
  }

  const installers = {}
  const cudaPayloads = []

  for (const a of assets) {
    if (!a || typeof a.name !== 'string' || a.name.endsWith('.sha256')) continue
    const url = a.browser_download_url || a.url

    const instMatch = a.name.match(INSTALLER_RE)
    if (instMatch) {
      const arch = instMatch[2]
      const tail = instMatch[3]
      const os = tail.startsWith('linux') ? 'linux' : tail.startsWith('windows') ? 'windows' : 'macos'
      const platformId = `${os}-${arch}`
      installers[platformId] = {
        platformId,
        name: a.name,
        url,
        size: Number(a.size) || 0,
        sha256Url: shaByName.get(a.name) || `${url}.sha256`,
      }
      continue
    }

    const cudaMatch = a.name.match(CUDA_PAYLOAD_RE)
    if (cudaMatch) {
      cudaPayloads.push({
        platformId: `${cudaMatch[3]}-${cudaMatch[2]}`,
        os: cudaMatch[3],
        arch: cudaMatch[2],
        name: a.name,
        url,
        size: Number(a.size) || 0,
        sha256Url: shaByName.get(a.name) || `${url}.sha256`,
      })
    }
  }

  return {
    tag: raw.tag_name || raw.tagName || '',
    version: String(raw.tag_name || raw.tagName || '').replace(/^v/, ''),
    name: raw.name || raw.tag_name || '',
    publishedAt: raw.published_at || raw.publishedAt || '',
    htmlUrl: raw.html_url || `${RELEASES_PAGE}/tag/${raw.tag_name || raw.tagName}`,
    prerelease: Boolean(raw.prerelease),
    installers,
    cudaPayloads,
  }
}

const ENGINE_ARCHIVE_RE = /^aildb-(\d+\.\d+\.\d+)-(x86_64|aarch64)-(linux|windows|macos)\.tar\.gz$/

/**
 * A release of the engine, as GitHub gives it: the archives of the command
 * line and MCP server, one for each platform.
 */
export function parseEngineRelease(raw = {}) {
  const assets = Array.isArray(raw.assets) ? raw.assets : []
  const shaByName = new Map()
  for (const a of assets) {
    if (a && typeof a.name === 'string' && a.name.endsWith('.sha256')) {
      shaByName.set(a.name.slice(0, -7), a.browser_download_url || a.url)
    }
  }
  const archives = {}
  for (const a of assets) {
    if (!a || typeof a.name !== 'string') continue
    const m = a.name.match(ENGINE_ARCHIVE_RE)
    if (!m) continue
    const url = a.browser_download_url || a.url
    const platformId = `${m[3]}-${m[2]}`
    archives[platformId] = {
      platformId,
      name: a.name,
      url,
      size: Number(a.size) || 0,
      sha256Url: shaByName.get(a.name) || `${url}.sha256`,
    }
  }
  const tag = raw.tag_name || raw.tagName || ''
  return {
    tag,
    version: String(tag).replace(/^v/, ''),
    publishedAt: raw.published_at || raw.publishedAt || '',
    htmlUrl: raw.html_url || `${ENGINE_RELEASES_PAGE}/tag/${tag}`,
    prerelease: Boolean(raw.prerelease),
    archives,
  }
}

/**
 * The releases of the engine that have an archive for every platform, newest
 * first as GitHub lists them: the versions before 0.3.0 had fewer.
 */
export function engineReleases(list) {
  if (!Array.isArray(list)) return []
  return list
    .filter((r) => r && !r.draft && !r.prerelease)
    .map(parseEngineRelease)
    .filter((r) => PLATFORM_ORDER.every((pid) => r.archives[pid]))
}

function makeFallbackEngineRelease(version, publishedAt, sizes) {
  const tag = `v${version}`
  const base = `${ENGINE_RELEASES_PAGE}/download/${tag}`
  const archives = {}
  for (const pid of PLATFORM_ORDER) {
    const { os, arch } = PLATFORM_META[pid]
    const name = `aildb-${version}-${arch}-${os}.tar.gz`
    archives[pid] = {
      platformId: pid,
      name,
      url: `${base}/${name}`,
      size: sizes[pid],
      sha256Url: `${base}/${name}.sha256`,
    }
  }
  return {
    tag,
    version,
    publishedAt,
    htmlUrl: `${ENGINE_RELEASES_PAGE}/tag/${tag}`,
    prerelease: false,
    archives,
  }
}

// The bytes are those GitHub lists for the assets of each release.
export const FALLBACK_ENGINE_RELEASES = [
  makeFallbackEngineRelease('0.5.0', '2027-01-02T01:20:11Z', {
    'linux-x86_64': 8095712,
    'linux-aarch64': 7217279,
    'windows-x86_64': 6650692,
    'macos-aarch64': 7436309,
    'macos-x86_64': 7991161,
  }),
  makeFallbackEngineRelease('0.4.1', '2026-12-30T05:19:09Z', {
    'linux-x86_64': 7691326,
    'linux-aarch64': 6843289,
    'windows-x86_64': 6372569,
    'macos-aarch64': 7148194,
    'macos-x86_64': 7631737,
  }),
  makeFallbackEngineRelease('0.4.0', '2026-12-20T02:35:31Z', {
    'linux-x86_64': 7689905,
    'linux-aarch64': 6833596,
    'windows-x86_64': 6382215,
    'macos-aarch64': 7135181,
    'macos-x86_64': 7631919,
  }),
  makeFallbackEngineRelease('0.3.2', '2026-12-15T12:45:17Z', {
    'linux-x86_64': 3929383,
    'linux-aarch64': 3710880,
    'windows-x86_64': 3132306,
    'macos-aarch64': 4159762,
    'macos-x86_64': 4477058,
  }),
  makeFallbackEngineRelease('0.3.1', '2026-12-14T04:56:20Z', {
    'linux-x86_64': 3911558,
    'linux-aarch64': 3693288,
    'windows-x86_64': 3109681,
    'macos-aarch64': 4143817,
    'macos-x86_64': 4458274,
  }),
]

export function formatBytes(bytes) {
  if (!bytes || bytes <= 0) return ''
  const mb = bytes / (1024 * 1024)
  if (mb >= 1024) {
    return `${(mb / 1024).toFixed(2)} GB`
  }
  return `${mb.toFixed(1)} MB`
}

// The installer for Windows is an .msi, and was an .exe until 0.2.0.
function makeFallbackRelease(version, publishedAt, sizes, windowsExt = 'exe') {
  const tag = `v${version}`
  const base = `${RELEASES_PAGE}/download/${tag}`
  const makeInst = (platformId, file, size) => ({
    platformId,
    name: file,
    url: `${base}/${file}`,
    size,
    sha256Url: `${base}/${file}.sha256`,
  })
  const makeCuda = (os, arch, file, size) => ({
    platformId: `${os}-${arch}`,
    os,
    arch,
    name: file,
    url: `${base}/${file}`,
    size,
    sha256Url: `${base}/${file}.sha256`,
  })

  return {
    tag,
    version,
    name: `aildb-desktop ${version}`,
    publishedAt,
    htmlUrl: `${RELEASES_PAGE}/tag/${tag}`,
    prerelease: false,
    installers: {
      'linux-x86_64': makeInst('linux-x86_64', `aildb-installer-${version}-x86_64-linux.tar.gz`, sizes.linuxX64),
      'linux-aarch64': makeInst('linux-aarch64', `aildb-installer-${version}-aarch64-linux.tar.gz`, sizes.linuxArm64),
      'windows-x86_64': makeInst('windows-x86_64', `aildb-installer-${version}-x86_64-windows.${windowsExt}`, sizes.winX64),
      'macos-aarch64': makeInst('macos-aarch64', `aildb-installer-${version}-aarch64-macos.dmg`, sizes.macArm64),
      'macos-x86_64': makeInst('macos-x86_64', `aildb-installer-${version}-x86_64-macos.dmg`, sizes.macX64),
    },
    cudaPayloads: [
      makeCuda('linux', 'x86_64', `aildb-payload-${version}-x86_64-linux-cuda.tar.gz`, sizes.cudaLinux),
      makeCuda('windows', 'x86_64', `aildb-payload-${version}-x86_64-windows-cuda.tar.gz`, sizes.cudaWin),
    ],
  }
}

export const FALLBACK_RELEASES = [
  makeFallbackRelease('0.3.2', '2027-01-02T05:21:24Z', {
    linuxX64: 73782659,
    linuxArm64: 70011681,
    winX64: 83365888,
    macArm64: 26415098,
    macX64: 28067432,
    cudaLinux: 1036713063,
    cudaWin: 672016790,
  }, 'msi'),
  makeFallbackRelease('0.3.1', '2026-12-30T20:53:12Z', {
    linuxX64: 72079594,
    linuxArm64: 68475217,
    winX64: 82190336,
    macArm64: 25817764,
    macX64: 27314142,
    cudaLinux: 1035754524,
    cudaWin: 671414125,
  }, 'msi'),
  makeFallbackRelease('0.3.0', '2026-12-30T15:29:15Z', {
    linuxX64: 72071011,
    linuxArm64: 68473818,
    winX64: 80740352,
    macArm64: 25817902,
    macX64: 27309403,
    cudaLinux: 1035766375,
    cudaWin: 670892971,
  }, 'msi'),
  makeFallbackRelease('0.2.0', '2026-12-20T05:45:49Z', {
    linuxX64: 70820833,
    linuxArm64: 67021625,
    winX64: 78758912,
    macArm64: 24780568,
    macX64: 26338382,
    cudaLinux: 1035445749,
    cudaWin: 670412982,
  }),
  makeFallbackRelease('0.1.2', '2026-12-15T16:36:28Z', {
    linuxX64: 54300922,
    linuxArm64: 53124699,
    winX64: 63587840,
    macArm64: 17805795,
    macX64: 18977082,
    cudaLinux: 1027315117,
    cudaWin: 663652082,
  }),
  makeFallbackRelease('0.1.1', '2026-12-14T08:09:31Z', {
    linuxX64: 54120408,
    linuxArm64: 52955630,
    winX64: 63396352,
    macArm64: 17719255,
    macX64: 18889154,
    cudaLinux: 1027241584,
    cudaWin: 663559829,
  }),
  makeFallbackRelease('0.1.0', '2026-12-14T01:49:27Z', {
    linuxX64: 53991614,
    linuxArm64: 52849810,
    winX64: 63285760,
    macArm64: 17673110,
    macX64: 18836790,
    cudaLinux: 1027231291,
    cudaWin: 663374504,
  }),
]
