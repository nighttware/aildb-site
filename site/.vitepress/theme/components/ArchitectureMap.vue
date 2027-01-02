<script setup lang="ts">
import { ref, computed } from 'vue'
import { useData } from 'vitepress'
import { getLocaleKey } from '../i18n/ui'
import { ARCHITECTURE, FLOWS, LAYERS, SOURCES } from '../i18n/architecture.mjs'

const { lang } = useData()
const t = computed(() => ARCHITECTURE[getLocaleKey(lang.value)])

const flow = ref<'all' | 'index' | 'search'>('all')
const chosen = ref('file')

// the place of a component in the way that is shown, from 1; 0 for one that is
// not on it
const place = (id: string) => (flow.value === 'all' ? 0 : FLOWS[flow.value].indexOf(id) + 1)

function show(next: 'all' | 'index' | 'search') {
  flow.value = next
  if (next !== 'all') chosen.value = FLOWS[next][0]
}
</script>

<template>
  <div class="arch-root">
    <div class="aildb-tabs arch-flows" role="group" :aria-label="t.flowsLabel">
      <button
        v-for="(name, id) in t.flows"
        :key="id"
        type="button"
        class="aildb-tab"
        :class="{ active: flow === id }"
        :aria-pressed="flow === id"
        @click="show(id)"
      >
        {{ name }}
      </button>
    </div>

    <div v-for="[layer, nodes] in LAYERS" :key="layer" class="arch-layer">
      <div class="arch-layer-name">{{ t.layers[layer] }}</div>
      <div class="arch-nodes">
        <button
          v-for="id in nodes"
          :key="id"
          type="button"
          class="arch-node"
          :class="{ chosen: chosen === id, off: flow !== 'all' && !place(id) }"
          :aria-pressed="chosen === id"
          @click="chosen = id"
        >
          <span v-if="place(id)" class="arch-place">{{ place(id) }}</span>
          {{ t.nodes[id][0] }}
        </button>
      </div>
    </div>

    <div class="arch-about" aria-live="polite">
      <strong>{{ t.nodes[chosen][0] }}</strong>
      <p>{{ t.nodes[chosen][1] }}</p>
      <p class="arch-sources">{{ t.sources }}: <span class="aildb-mono">{{ SOURCES[chosen] }}</span></p>
    </div>
  </div>
</template>

<style scoped>
.arch-root {
  margin: 24px 0;
}

.arch-flows {
  border-bottom: 1px solid var(--aildb-border);
}

.arch-layer {
  display: grid;
  grid-template-columns: 168px minmax(0, 1fr);
  gap: 8px 20px;
  align-items: center;
  padding: 14px 0;
  border-bottom: 1px solid var(--aildb-border);
}

.arch-layer-name {
  font-size: 14px;
  line-height: 20px;
  color: var(--aildb-text-secondary);
}

.arch-nodes {
  display: flex;
  flex-wrap: wrap;
  gap: 10px;
}

.arch-node {
  flex: 1 1 128px;
  min-height: 48px;
  padding: 6px 12px;
  border: 1px solid var(--aildb-border-strong);
  border-radius: 3px;
  background: var(--aildb-surface);
  font-size: 15px;
  line-height: 20px;
  text-align: left;
  color: var(--aildb-text);
}

.arch-node:hover {
  background: var(--aildb-surface-hover);
}

.arch-node.chosen {
  border-color: var(--aildb-accent);
  box-shadow: inset 0 0 0 1px var(--aildb-accent);
}

.arch-node.off {
  border-color: var(--aildb-border);
  background: transparent;
  color: var(--aildb-text-muted);
}

.arch-place {
  margin-right: 6px;
  font-family: var(--vp-font-family-mono);
  color: var(--aildb-accent);
}

.arch-about {
  min-height: 148px;
  padding-top: 16px;
}

.arch-about p {
  margin: 6px 0 0;
  font-size: 15px;
  line-height: 24px;
}

.arch-about .arch-sources {
  font-size: 13px;
  color: var(--aildb-text-secondary);
}

.arch-root button:focus-visible {
  outline: 2px solid var(--aildb-accent);
  outline-offset: 2px;
}

@media (max-width: 640px) {
  .arch-layer {
    grid-template-columns: minmax(0, 1fr);
  }

  .arch-about {
    min-height: 200px;
  }
}
</style>
