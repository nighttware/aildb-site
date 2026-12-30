<script setup lang="ts">
import { computed } from 'vue'
import { useData, withBase } from 'vitepress'
import {
  useReleases,
  PLATFORM_META,
  formatBytes,
} from '../composables/useReleases'
import { UI_STRINGS, getLocaleKey } from '../i18n/ui'
import FileVolume from './FileVolume.vue'
import DesktopShowcase from './DesktopShowcase.vue'
import QuickstartTabs from './QuickstartTabs.vue'
import DownloadMatrix from './DownloadMatrix.vue'

const { lang } = useData()
const t = computed(() => UI_STRINGS[getLocaleKey(lang.value)])

const {
  latestRelease,
  latestEngine,
  detectedPlatform,
  siblingPlatform,
  activePlatformId,
  primaryAsset,
  selectPlatform,
} = useReleases()

const activeMeta = computed(() => (PLATFORM_META as any)[activePlatformId.value])
const altPlatformId = computed(() => {
  if (!siblingPlatform.value || !detectedPlatform.value) return null
  return activePlatformId.value === detectedPlatform.value
    ? siblingPlatform.value
    : detectedPlatform.value
})
const altMeta = computed(() =>
  altPlatformId.value ? (PLATFORM_META as any)[altPlatformId.value] : null,
)

// The title is three short sentences, each on a line of its own.
const heroLines = computed(() => t.value.heroTitle.match(/[^.]+\./g) ?? [t.value.heroTitle])
</script>

<template>
  <main class="aildb-home">
    <section class="aildb-container hero">
      <div class="hero-text">
        <h1 class="hero-title">
          <span v-for="line in heroLines" :key="line">{{ `${line.trim()} ` }}</span>
        </h1>
        <p class="hero-subtitle">{{ t.heroSubtitle }}</p>

        <div class="hero-actions">
          <a
            v-if="detectedPlatform && primaryAsset"
            :href="primaryAsset.url"
            class="aildb-btn aildb-btn-accent"
          >
            {{ t.downloadFor }} {{ activeMeta.shortLabel }}
          </a>
          <a v-else href="#downloads" class="aildb-btn aildb-btn-accent">{{ t.downloadGeneric }}</a>
          <a :href="withBase(t.docsPath)" class="aildb-btn">{{ t.readDocs }}</a>
        </div>

        <p class="hero-note">
          <span>{{ t.desktopName }} {{ latestRelease.tag }}</span>
          <span v-if="detectedPlatform && primaryAsset"> · {{ formatBytes(primaryAsset.size) }}</span>
          <span> · {{ t.engineName }} {{ latestEngine.tag }}</span>
          <br />
          <a href="#downloads" class="aildb-link">{{ t.otherDownloads }}</a>
          <template v-if="detectedPlatform && altMeta && altPlatformId">
            ·
            <button type="button" class="aildb-link" @click="selectPlatform(altPlatformId)">
              {{ t.switchArchPrefix }} {{ altMeta.archLabel }}?
            </button>
          </template>
        </p>
        <p class="hero-note">{{ t.includesNote }}</p>
      </div>

      <FileVolume class="hero-volume" :label="t.volumeLabel" :layers="t.volumeLayers" />
    </section>

    <section class="aildb-section">
      <div class="aildb-container">
        <DesktopShowcase />
      </div>
    </section>

    <section class="aildb-section">
      <div class="aildb-container aildb-split">
        <div class="aildb-section-header">
          <h2>{{ t.featuresHeading }}</h2>
          <p>{{ t.featuresSubtitle }}</p>
        </div>
        <div>
          <div v-for="feat in t.features" :key="feat.title" class="feat">
            <h3>{{ feat.title }}</h3>
            <p>{{ feat.body }}</p>
          </div>
        </div>
      </div>
    </section>

    <section class="aildb-section aildb-section-alt">
      <div class="aildb-container aildb-split">
        <div class="aildb-section-header">
          <h2>{{ t.quickstartHeading }}</h2>
          <p>{{ t.quickstartSubtitle }}</p>
        </div>
        <QuickstartTabs />
      </div>
    </section>

    <section class="aildb-section">
      <div class="aildb-container aildb-split">
        <div class="aildb-section-header">
          <h2>{{ t.perfHeading }}</h2>
          <p>{{ t.perfSubtitle }}</p>
        </div>
        <div>
          <table class="perf">
            <thead>
              <tr>
                <th v-for="column in t.perfColumns" :key="column" scope="col">{{ column }}</th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="stat in t.perfStats" :key="stat.value">
                <th scope="row">{{ stat.vectors }}</th>
                <td>{{ stat.result }}</td>
                <td class="perf-value aildb-mono">{{ stat.value }}</td>
              </tr>
            </tbody>
          </table>
          <p class="perf-foot">{{ t.perfFootnote }}</p>
          <a :href="withBase(t.perfDocsPath)" class="aildb-link">{{ t.perfLink }}</a>
        </div>
      </div>
    </section>

    <section id="downloads" class="aildb-section aildb-section-alt">
      <div class="aildb-container">
        <div class="aildb-section-header downloads-header">
          <h2>{{ t.downloadsHeading }}</h2>
          <p>{{ t.downloadsSubtitle }}</p>
        </div>
        <DownloadMatrix />
      </div>
    </section>

    <section class="aildb-section">
      <div class="aildb-container aildb-split">
        <div class="aildb-section-header">
          <h2>{{ t.ecosystemHeading }}</h2>
          <p>{{ t.ecosystemSubtitle }}</p>
        </div>
        <div class="repos">
          <div class="repo">
            <h3 class="aildb-mono">{{ t.engineRepoTitle }}</h3>
            <p>{{ t.engineRepoDesc }}</p>
            <a
              href="https://github.com/nighttware/aildb"
              target="_blank"
              rel="noopener noreferrer"
              class="aildb-link"
            >{{ t.viewOnGithub }}</a>
          </div>
          <div class="repo">
            <h3 class="aildb-mono">{{ t.desktopRepoTitle }}</h3>
            <p>{{ t.desktopRepoDesc }}</p>
            <a
              href="https://github.com/nighttware/aildb-desktop"
              target="_blank"
              rel="noopener noreferrer"
              class="aildb-link"
            >{{ t.viewOnGithub }}</a>
          </div>
        </div>
      </div>
    </section>
  </main>
</template>

<style scoped>
.hero {
  display: grid;
  grid-template-columns: minmax(0, 1fr) minmax(0, clamp(320px, 28vw, 420px));
  align-items: center;
  gap: 56px 80px;
  /* more air in a tall window; in a short one the buttons stay in view */
  padding-top: clamp(72px, 12vh, 128px);
  padding-bottom: clamp(80px, 12vh, 128px);
}

.hero-title {
  margin: 0;
  font-size: clamp(36px, 4.4vw, 70px);
  line-height: 1.08;
  font-weight: 500;
  letter-spacing: -0.03em;
}

.hero-title span {
  display: block;
}

.hero-subtitle {
  margin: 26px 0 32px;
  max-width: 760px;
  font-size: 18px;
  line-height: 28px;
  color: var(--aildb-text-secondary);
}

.hero-actions {
  display: flex;
  flex-wrap: wrap;
  gap: 12px;
}

.hero-note {
  margin: 18px 0 0;
  max-width: 620px;
  font-size: 14px;
  line-height: 23px;
  color: var(--aildb-text-muted);
}

.feat {
  display: grid;
  grid-template-columns: minmax(0, 2fr) minmax(0, 3fr);
  gap: 6px 32px;
  padding: 20px 0;
  border-top: 1px solid var(--aildb-border);
}

.feat h3 {
  margin: 0;
  font-size: 17px;
  line-height: 25px;
}

.feat p {
  margin: 0;
  font-size: 15px;
  line-height: 24px;
  color: var(--aildb-text-secondary);
}

.perf {
  width: 100%;
  border-collapse: collapse;
}

.perf th,
.perf td {
  padding: 15px 14px 15px 0;
  text-align: left;
  font-size: 15px;
}

.perf tbody tr {
  border-top: 1px solid var(--aildb-border);
}

.perf thead th {
  padding: 0 14px 10px 0;
  font-size: 14px;
  font-weight: 400;
}

.perf thead th,
.perf td {
  color: var(--aildb-text-secondary);
}

.perf .perf-value {
  font-size: 22px;
  font-weight: 500;
  white-space: nowrap;
  color: var(--aildb-accent);
}

.perf-foot {
  margin: 18px 0 14px;
  font-size: 13px;
  line-height: 20px;
  color: var(--aildb-text-muted);
}

.downloads-header {
  margin-bottom: 36px;
}

.repos {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(min(280px, 100%), 1fr));
  gap: 32px;
}

.repo {
  padding-top: 20px;
  border-top: 1px solid var(--aildb-border-strong);
}

.repo h3 {
  margin: 0;
  font-size: 17px;
}

.repo p {
  margin: 10px 0 14px;
  font-size: 15px;
  line-height: 24px;
  color: var(--aildb-text-secondary);
}

@media (max-width: 860px) {
  .hero {
    grid-template-columns: minmax(0, 1fr);
    padding-top: 48px;
    padding-bottom: 56px;
  }

  .hero-volume {
    max-width: 340px;
  }

  .feat {
    grid-template-columns: minmax(0, 1fr);
  }
}
</style>
