<script setup lang="ts">
import { ref, computed } from 'vue'
import { useData } from 'vitepress'
import { shot } from '../composables/shots'
import { UI_STRINGS, getLocaleKey } from '../i18n/ui'

const { lang, isDark } = useData()
const t = computed(() => UI_STRINGS[getLocaleKey(lang.value)])

type TabId = 'search' | 'index' | 'browser' | 'build' | 'mcp'
const activeTab = ref<TabId>('search')

const TAB_ASSETS: Record<TabId, { dark: string; light?: string }> = {
  search: {
    dark: '/images/shots/search-feed-dark.png',
    light: '/images/shots/search-feed-light.png',
  },
  index: {
    dark: '/images/shots/index-dark.png',
    light: '/images/shots/index-light.png',
  },
  browser: {
    dark: '/images/shots/browser-dark.png',
    light: '/images/shots/browser-light.png',
  },
  build: {
    dark: '/images/shots/build-dark.png',
    light: '/images/shots/build-light.png',
  },
  mcp: {
    dark: '/images/shots/mcp-dark.png',
    light: '/images/shots/mcp-light.png',
  },
}

const currentMeta = computed(
  () => t.value.showcaseTabs.find((x) => x.id === activeTab.value) || t.value.showcaseTabs[0],
)

const currentImage = computed(() => {
  const asset = TAB_ASSETS[activeTab.value]
  const path = !isDark.value && asset.light ? asset.light : asset.dark
  return shot(path)
})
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
        :alt="`aildb-desktop — ${currentMeta.label}`"
        width="2400"
        height="1560"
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
