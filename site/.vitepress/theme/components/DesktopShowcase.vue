<script setup lang="ts">
import { ref, computed } from 'vue'
import { useData } from 'vitepress'
import { shot, shotSrcset } from '../composables/shots'
import { UI_STRINGS, getLocaleKey } from '../i18n/ui'

const { lang, isDark } = useData()
const t = computed(() => UI_STRINGS[getLocaleKey(lang.value)])

type TabId = 'search' | 'index' | 'browser' | 'build' | 'mcp'
const activeTab = ref<TabId>('search')

const TAB_ASSETS: Record<TabId, { dark: string; light?: string }> = {
  search: {
    dark: '/images/shots/search-feed-dark.webp',
    light: '/images/shots/search-feed-light.webp',
  },
  index: {
    dark: '/images/shots/index-dark.webp',
    light: '/images/shots/index-light.webp',
  },
  browser: {
    dark: '/images/shots/browser-dark.webp',
    light: '/images/shots/browser-light.webp',
  },
  build: {
    dark: '/images/shots/build-dark.webp',
    light: '/images/shots/build-light.webp',
  },
  mcp: {
    dark: '/images/shots/mcp-dark.webp',
    light: '/images/shots/mcp-light.webp',
  },
}

const currentMeta = computed(
  () => t.value.showcaseTabs.find((x) => x.id === activeTab.value) || t.value.showcaseTabs[0],
)

const currentPath = computed(() => {
  const asset = TAB_ASSETS[activeTab.value]
  return !isDark.value && asset.light ? asset.light : asset.dark
})

const currentImage = computed(() => shot(currentPath.value))
const currentSrcset = computed(() => shotSrcset(currentPath.value))
</script>

<template>
  <div class="aildb-split">
    <div class="aildb-section-header">
      <h2>{{ t.showcaseLabel }}</h2>
      <p>{{ currentMeta.caption }}</p>
    </div>

    <div>
      <div class="aildb-tabs showcase-tabs" role="tablist" :aria-label="t.showcaseLabel">
        <button
          v-for="tab in t.showcaseTabs"
          :key="tab.id"
          type="button"
          role="tab"
          :aria-selected="activeTab === tab.id"
          class="aildb-tab"
          :class="{ active: activeTab === tab.id }"
          @click="activeTab = tab.id"
        >
          {{ tab.label }}
        </button>
      </div>

      <img
        :src="currentImage"
        :srcset="currentSrcset"
        sizes="(max-width: 860px) calc(100vw - 48px), min(1038px, calc((100vw - 136px) * 0.75))"
        :alt="`aildb-desktop — ${currentMeta.label}`"
        width="2400"
        height="1560"
        loading="lazy"
        decoding="async"
        class="showcase-img"
      />
    </div>
  </div>
</template>

<style scoped>
.showcase-tabs {
  margin-bottom: 20px;
  border-bottom: 1px solid var(--aildb-border);
}

.showcase-img {
  display: block;
  width: 100%;
  height: auto;
  border: 1px solid var(--aildb-border-strong);
  border-radius: 4px;
}
</style>
