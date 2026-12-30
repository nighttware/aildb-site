<script setup lang="ts">
import { ref, computed } from 'vue'
import { useData } from 'vitepress'
import { UI_STRINGS, getLocaleKey } from '../i18n/ui'
import BrandIcon from './BrandIcon.vue'

const { lang } = useData()
const t = computed(() => UI_STRINGS[getLocaleKey(lang.value)])

const activeId = ref('cli')
const copiedId = ref<string | null>(null)

const currentTab = computed(
  () => t.value.quickstartTabs.find((x) => x.id === activeId.value) || t.value.quickstartTabs[0],
)

async function copyCode() {
  try {
    await navigator.clipboard.writeText(currentTab.value.code)
    copiedId.value = currentTab.value.id
    setTimeout(() => {
      if (copiedId.value === currentTab.value.id) copiedId.value = null
    }, 1800)
  } catch {
    // Ignore clipboard API failure
  }
}
</script>

<template>
  <div>
    <div class="qs-header">
      <div class="aildb-tabs" role="tablist">
        <button
          v-for="tab in t.quickstartTabs"
          :key="tab.id"
          type="button"
          role="tab"
          :aria-selected="activeId === tab.id"
          class="aildb-tab"
          :class="{ active: activeId === tab.id }"
          @click="activeId = tab.id"
        >
          {{ tab.label }}
        </button>
      </div>

      <button type="button" class="qs-copy" @click="copyCode">
        <BrandIcon :name="copiedId === currentTab.id ? 'check' : 'copy'" :size="15" />
        <span>{{ copiedId === currentTab.id ? t.copied : t.copy }}</span>
      </button>
    </div>

    <pre class="qs-pre" tabindex="0"><code>{{ currentTab.code }}</code></pre>

    <p class="qs-note">{{ currentTab.note }}</p>
  </div>
</template>

<style scoped>
.qs-header {
  display: flex;
  align-items: flex-end;
  justify-content: space-between;
  gap: 20px;
  border-bottom: 1px solid var(--aildb-border);
}

.qs-copy {
  display: inline-flex;
  align-items: center;
  gap: 7px;
  min-height: 44px;
  font-size: 14px;
  color: var(--aildb-text-secondary);
}

.qs-copy:hover {
  color: var(--aildb-text);
}

.qs-pre {
  margin: 0;
  padding: 24px 0;
  overflow-x: auto;
  font-family: var(--vp-font-family-mono);
  font-size: 14px;
  line-height: 23px;
  color: var(--aildb-text);
}

.qs-note {
  margin: 0;
  padding-top: 16px;
  border-top: 1px solid var(--aildb-border);
  font-size: 14px;
  line-height: 21px;
  color: var(--aildb-text-secondary);
}
</style>
