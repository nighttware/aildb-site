<script setup lang="ts">
import { ref, computed } from 'vue'
import { useData } from 'vitepress'
import { getLocaleKey } from '../i18n/ui'
import { ARCHITECTURE, BLOCKS } from '../i18n/architecture.mjs'

const { lang } = useData()
const t = computed(() => ARCHITECTURE[getLocaleKey(lang.value)])
const chosen = ref('root2')
</script>

<template>
  <div class="blocks-root">
    <div class="blocks-row" role="group" :aria-label="t.blocksLabel">
      <button
        v-for="id in BLOCKS"
        :key="id"
        type="button"
        class="blocks-one"
        :class="[{ chosen: chosen === id }, `is-${id}`]"
        :aria-pressed="chosen === id"
        @click="chosen = id"
      >
        <span>{{ t.blocks[id][0] }}</span>
        <small>{{ t.blocks[id][1] }}</small>
      </button>
    </div>
    <table>
      <thead>
        <tr>
          <th>{{ t.field }}</th>
          <th>{{ t.holds }}</th>
        </tr>
      </thead>
      <tbody>
        <tr v-for="[name, what] in t.blocks[chosen][2]" :key="name">
          <td>{{ name }}</td>
          <td>{{ what }}</td>
        </tr>
      </tbody>
    </table>
  </div>
</template>

<style scoped>
.blocks-root {
  margin: 24px 0;
}

.blocks-row {
  display: flex;
  overflow-x: auto;
  padding: 3px;
}

.blocks-one {
  flex: 1 0 104px;
  min-height: 62px;
  margin-right: -1px;
  padding: 8px 10px;
  border: 1px solid var(--aildb-border-strong);
  background: var(--aildb-surface);
  font-size: 14px;
  line-height: 20px;
  text-align: left;
  color: var(--aildb-text);
}

.blocks-one small {
  display: block;
  font-size: 12px;
  line-height: 18px;
  color: var(--aildb-text-secondary);
}

.blocks-one:hover {
  background: var(--aildb-surface-hover);
}

.blocks-one.is-root,
.blocks-one.is-tail {
  background: transparent;
  color: var(--aildb-text-secondary);
}

.blocks-one.is-tail {
  border-style: dashed;
}

.blocks-one.chosen {
  position: relative;
  border-color: var(--aildb-accent);
  box-shadow: inset 0 0 0 1px var(--aildb-accent);
}

.blocks-root table {
  display: table;
  width: 100%;
  min-height: 190px;
  margin: 12px 0 0;
}

.blocks-root td:first-child {
  width: 190px;
}

.blocks-root button:focus-visible {
  position: relative;
  outline: 2px solid var(--aildb-accent);
  outline-offset: 2px;
}

@media (max-width: 640px) {
  .blocks-root td:first-child {
    width: 110px;
  }
}
</style>
