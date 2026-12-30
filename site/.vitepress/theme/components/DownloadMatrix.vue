<script setup lang="ts">
import { ref, computed } from 'vue'
import { useData } from 'vitepress'
import {
  useReleases,
  PLATFORM_ORDER,
  PLATFORM_META,
  RELEASES_PAGE,
  ENGINE_RELEASES_PAGE,
  formatBytes,
  engineOfDesktop,
} from '../composables/useReleases'
import { UI_STRINGS, getLocaleKey } from '../i18n/ui'
import BrandIcon from './BrandIcon.vue'

defineProps<{
  embedded?: boolean
}>()

const { lang } = useData()
const t = computed(() => UI_STRINGS[getLocaleKey(lang.value)])

const {
  releases,
  latestRelease,
  latestEngine,
  selectedRelease,
  selectedTag,
  detectedPlatform,
  activePlatformId,
} = useReleases()

// The engine that the installers of the release that is selected install.
const bundledEngine = computed(() => engineOfDesktop(selectedRelease.value.version))
// The archive of the command line alone for the platform that is detected or chosen.
const cliArchive = computed(
  () => latestEngine.value.archives[activePlatformId.value] || latestEngine.value.archives['linux-x86_64'],
)

const showOffline = ref(false)
const copiedVerify = ref<string | null>(null)

const orderedPlatforms = computed(() => {
  const detected = detectedPlatform.value
  return [...PLATFORM_ORDER].sort((a, b) => {
    if (a === detected) return -1
    if (b === detected) return 1
    return 0
  })
})

function hintText(key: string): string {
  const s = t.value as any
  return s[key] || ''
}

async function copyVerify(platformId: string, filename: string) {
  const meta = (PLATFORM_META as any)[platformId]
  if (!meta) return
  try {
    await navigator.clipboard.writeText(meta.verifyCmd(filename))
    copiedVerify.value = platformId
    setTimeout(() => {
      if (copiedVerify.value === platformId) copiedVerify.value = null
    }, 1800)
  } catch {
    // Ignore clipboard failure
  }
}
</script>

<template>
  <div class="dl-root" :class="{ 'dl-embedded': embedded }">
    <div class="dl-toolbar">
      <div class="dl-version-box">
        <label for="aildb-version-select">{{ t.versionLabel }}</label>
        <select
          id="aildb-version-select"
          v-model="selectedTag"
          class="dl-select"
        >
          <option v-for="rel in releases" :key="rel.tag" :value="rel.tag">
            {{ t.desktopName }} {{ rel.tag }}{{ rel.tag === latestRelease.tag ? ` (${t.latestTag})` : '' }}
          </option>
        </select>
      </div>

      <a
        :href="selectedRelease.htmlUrl || RELEASES_PAGE"
        target="_blank"
        rel="noopener noreferrer"
        class="aildb-link"
      >
        {{ t.allReleasesLink }}
      </a>
    </div>

    <p class="dl-versions" data-test="versions">
      <span>{{ t.desktopName }} {{ selectedRelease.tag }}</span>
      <template v-if="bundledEngine">
        <span>{{ t.installsEngine }}</span>
        <span>{{ t.engineName }} v{{ bundledEngine }}</span>
      </template>
    </p>

    <table class="dl-table">
      <thead>
        <tr>
          <th scope="col">{{ t.platformColumn }}</th>
          <th scope="col">{{ t.computesColumn }}</th>
          <th scope="col">{{ t.fileColumn }}</th>
          <th scope="col">{{ t.sizeColumn }}</th>
          <th scope="col">{{ t.checksumColumn }}</th>
        </tr>
      </thead>
      <tbody>
        <template v-for="pid in orderedPlatforms" :key="pid">
          <tr v-if="selectedRelease.installers[pid]">
            <th scope="row">
              {{ (PLATFORM_META as any)[pid].shortLabel }}
              <span v-if="detectedPlatform === pid" class="dl-detected">{{ t.detected }}</span>
            </th>
            <td>{{ (PLATFORM_META as any)[pid].backends.join(', ') }}</td>
            <td>
              <a :href="selectedRelease.installers[pid].url" class="aildb-link aildb-mono dl-file">{{
                selectedRelease.installers[pid].name
              }}</a>
              <span class="dl-hint">{{ hintText((PLATFORM_META as any)[pid].installHintKey) }}</span>
            </td>
            <td class="dl-size aildb-mono">{{ formatBytes(selectedRelease.installers[pid].size) }}</td>
            <td class="dl-sums">
              <a
                :href="selectedRelease.installers[pid].sha256Url"
                class="aildb-link"
                :aria-label="`${t.sha256Label} — ${selectedRelease.installers[pid].name}`"
                target="_blank"
                rel="noopener noreferrer"
              >{{ t.sha256Label }}</a>
              <button
                type="button"
                class="dl-verify"
                :title="(PLATFORM_META as any)[pid].verifyCmd(selectedRelease.installers[pid].name)"
                @click="copyVerify(pid, selectedRelease.installers[pid].name)"
              >
                <BrandIcon :name="copiedVerify === pid ? 'check' : 'copy'" :size="13" />
                <span>{{ copiedVerify === pid ? t.copied : t.verifyLabel }}</span>
              </button>
            </td>
          </tr>
        </template>
      </tbody>
    </table>

    <p class="dl-cuda-note">{{ t.cudaNote }}</p>

    <div class="dl-cli" data-test="cli">
      <div>
        <h3>{{ t.cliOnlyHeading }}</h3>
        <p>{{ t.cliOnlyDesc }}</p>
      </div>
      <div class="dl-cli-links">
        <span>{{ t.engineName }} {{ latestEngine.tag }}</span>
        <span>
          <a :href="cliArchive.url" class="aildb-link aildb-mono dl-file">{{ cliArchive.name }}</a>
        </span>
        <span>
          <span class="aildb-mono">{{ formatBytes(cliArchive.size) }}</span>
          ·
          <a
            :href="cliArchive.sha256Url"
            class="aildb-link"
            :aria-label="`${t.sha256Label} — ${cliArchive.name}`"
            target="_blank"
            rel="noopener noreferrer"
          >{{ t.sha256Label }}</a>
          ·
          <a
            :href="latestEngine.htmlUrl || ENGINE_RELEASES_PAGE"
            target="_blank"
            rel="noopener noreferrer"
            class="aildb-link"
          >{{ t.cliOnlyLink }}</a>
        </span>
      </div>
    </div>

    <div v-if="selectedRelease.cudaPayloads.length > 0" class="dl-extra">
      <button
        type="button"
        class="dl-extra-toggle"
        :aria-expanded="showOffline"
        @click="showOffline = !showOffline"
      >
        <BrandIcon name="chevron-down" :size="15" :class="{ 'dl-open': showOffline }" />
        <span>{{ t.offlineToggle }}</span>
      </button>

      <div v-if="showOffline">
        <h3>{{ t.cudaHeading }} ({{ selectedRelease.tag }})</h3>
        <p>{{ t.cudaDesc }}</p>
        <div v-for="p in selectedRelease.cudaPayloads" :key="p.name" class="dl-cuda-row">
          <a :href="p.url" class="aildb-link aildb-mono dl-file">{{ p.name }}</a>
          <span class="aildb-mono">{{ formatBytes(p.size) }}</span>
          <a
            :href="p.sha256Url"
            class="aildb-link"
            :aria-label="`${t.sha256Label} — ${p.name}`"
            target="_blank"
            rel="noopener noreferrer"
          >{{ t.sha256Label }}</a>
        </div>
      </div>
    </div>
  </div>
</template>

<style scoped>
/* the block is as wide as the first page or as a column of the
   documentation: how it is laid out goes by its own width */
.dl-root {
  container-type: inline-size;
  font-size: 14px;
  line-height: 21px;
  color: var(--aildb-text-secondary);
}

.dl-embedded {
  margin: 24px 0;
}

.dl-toolbar {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
}

.dl-version-box {
  display: flex;
  align-items: center;
  gap: 12px;
}

.dl-select {
  appearance: auto;
  min-height: 40px;
  padding: 0 10px;
  border: 1px solid var(--aildb-border-strong);
  border-radius: 3px;
  font-family: inherit;
  font-size: 14px;
  background: var(--aildb-surface);
  color: var(--aildb-text);
}

.dl-root .dl-versions {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
  margin: 12px 0 28px;
  line-height: 21px;
}

.dl-root .dl-table {
  display: table;
  width: 100%;
  margin: 0;
  border-collapse: collapse;
}

.dl-root .dl-table tr {
  border: 0;
  background: transparent;
}

.dl-root .dl-table tbody tr {
  border-top: 1px solid var(--aildb-border);
}

.dl-root .dl-table :is(th, td) {
  padding: 14px 18px 14px 0;
  border: 0;
  background: transparent;
  text-align: left;
  vertical-align: top;
  font-size: 14px;
  line-height: 21px;
  color: var(--aildb-text-secondary);
}

.dl-root .dl-table thead th {
  padding-top: 0;
  padding-bottom: 10px;
  font-weight: 400;
}

.dl-root .dl-table tbody th {
  font-size: 16px;
  font-weight: 500;
  color: var(--aildb-text);
}

.dl-detected {
  display: block;
  font-size: 13px;
  font-weight: 400;
  color: var(--aildb-accent);
}

.dl-file {
  font-size: 13px;
  overflow-wrap: anywhere;
}

.dl-hint {
  display: block;
  margin-top: 2px;
  font-size: 13px;
  color: var(--aildb-text-muted);
}

.dl-root .dl-table .dl-size {
  font-size: 13px;
  white-space: nowrap;
}

.dl-verify {
  display: flex;
  align-items: center;
  gap: 6px;
  margin-top: 2px;
  font-size: 13px;
  color: var(--aildb-text-secondary);
}

.dl-verify:hover {
  color: var(--aildb-text);
}

.dl-root .dl-cuda-note {
  margin: 14px 0 0;
  font-size: 13px;
  line-height: 20px;
  color: var(--aildb-text-muted);
}

.dl-cli {
  display: grid;
  grid-template-columns: minmax(0, 3fr) minmax(0, 2fr);
  gap: 14px 48px;
  margin-top: 40px;
  padding-top: 24px;
  border-top: 1px solid var(--aildb-border-strong);
}

.dl-root h3 {
  margin: 0;
  font-size: 17px;
  line-height: 24px;
  letter-spacing: normal;
  color: var(--aildb-text);
}

.dl-root h3 + p {
  margin: 8px 0 0;
  font-size: 15px;
  line-height: 23px;
}

.dl-cli-links {
  display: flex;
  flex-direction: column;
  gap: 4px;
}

.dl-extra {
  margin-top: 28px;
  padding-top: 14px;
  border-top: 1px solid var(--aildb-border);
}

.dl-extra-toggle {
  display: inline-flex;
  align-items: center;
  gap: 9px;
  min-height: 44px;
  font-size: 15px;
  color: var(--aildb-text);
}

.dl-open {
  transform: rotate(180deg);
}

.dl-extra h3 {
  margin-top: 10px;
}

.dl-cuda-row {
  display: flex;
  flex-wrap: wrap;
  gap: 4px 20px;
  margin-top: 14px;
  padding-top: 12px;
  border-top: 1px solid var(--aildb-border);
}

/* a row of the table is a block of lines where its columns do not fit */
@container (max-width: 800px) {
  .dl-root .dl-table thead {
    position: absolute;
    width: 1px;
    height: 1px;
    overflow: hidden;
    clip-path: inset(50%);
  }

  .dl-root .dl-table,
  .dl-root .dl-table tbody {
    display: block;
  }

  .dl-root .dl-table tbody tr {
    display: grid;
    grid-template-columns: minmax(0, 1fr) auto;
    gap: 4px 20px;
    padding: 16px 0;
  }

  .dl-root .dl-table :is(th, td) {
    padding: 0;
  }

  .dl-detected {
    display: inline-block;
  }

  .dl-root .dl-table td:nth-child(3) {
    grid-column: 1 / -1;
  }

  .dl-verify {
    display: inline-flex;
    margin: 0 0 0 16px;
  }

  .dl-cli {
    grid-template-columns: minmax(0, 1fr);
  }
}
</style>
