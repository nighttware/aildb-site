<script setup lang="ts">
import { ref, computed } from 'vue'
import { useData } from 'vitepress'
import { shot } from '../composables/shots'
import { UI_STRINGS, getLocaleKey } from '../i18n/ui'
import BrandIcon from './BrandIcon.vue'

const { lang, isDark } = useData()
const t = computed(() => UI_STRINGS[getLocaleKey(lang.value)])

type TabId = 'search' | 'index' | 'browser' | 'build' | 'mcp'
const activeTab = ref<TabId>('search')

const TAB_ASSETS: Record<TabId, { icon: string; dark: string; light?: string }> = {
  search: {
    icon: 'search',
    dark: '/images/shots/search-feed-dark.png',
    light: '/images/shots/search-feed-light.png',
  },
  index: {
    icon: 'layers',
    dark: '/images/shots/index-dark.png',
    light: '/images/shots/index-light.png',
  },
  browser: {
    icon: 'list',
    dark: '/images/shots/browser-dark.png',
    light: '/images/shots/browser-light.png',
  },
  build: {
    icon: 'hammer',
    dark: '/images/shots/build-dark.png',
    light: '/images/shots/build-light.png',
  },
  mcp: {
    icon: 'plug',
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
  <div class="showcase-wrap">
    <div class="showcase-tabs" role="tablist" :aria-label="t.showcaseLabel">
      <button
        v-for="tab in t.showcaseTabs"
        :key="tab.id"
        type="button"
        role="tab"
        :aria-selected="activeTab === tab.id"
        class="showcase-tab"
        :class="{ active: activeTab === tab.id }"
        @click="activeTab = tab.id"
      >
        <BrandIcon :name="TAB_ASSETS[tab.id].icon" :size="15" />
        <span>{{ tab.label }}</span>
      </button>
    </div>

    <div class="showcase-window">
      <img
        :src="currentImage"
        :alt="`aildb-desktop — ${currentMeta.label}`"
        class="showcase-img"
      />
    </div>

    <p class="showcase-caption">{{ currentMeta.caption }}</p>
  </div>
</template>

<style scoped>
.showcase-wrap {
  margin-top: 44px;
}

.showcase-tabs {
  display: flex;
  flex-wrap: wrap;
  justify-content: center;
  gap: 8px;
  margin-bottom: 18px;
}

.showcase-tab {
  display: inline-flex;
  align-items: center;
  gap: 7px;
  padding: 7px 14px;
  border-radius: 999px;
  font-size: 0.85rem;
  font-weight: 500;
  background: var(--aildb-surface-alt);
  border: 1px solid var(--aildb-border);
  color: var(--aildb-text-secondary);
  cursor: pointer;
  transition: all 0.15s ease;
}

.showcase-tab:hover {
  background: var(--aildb-surface-hover);
  border-color: var(--aildb-border-strong);
  color: var(--aildb-text);
}

.showcase-tab.active {
  background: var(--aildb-accent-soft);
  border-color: var(--aildb-accent);
  color: var(--aildb-accent);
}

.showcase-window {
  border-radius: 18px;
  overflow: hidden;
  border: 1px solid var(--aildb-border-strong);
  background: var(--aildb-surface);
  box-shadow: 0 22px 54px var(--aildb-shadow);
}

.showcase-img {
  display: block;
  width: 100%;
  height: auto;
}

.showcase-caption {
  margin: 14px auto 0;
  max-width: 660px;
  text-align: center;
  font-size: 0.9rem;
  line-height: 1.55;
  color: var(--aildb-text-secondary);
}
</style>
