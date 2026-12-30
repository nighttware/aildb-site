<script setup lang="ts">
import { computed } from 'vue'
import { openedMark } from '../composables/mark.mjs'

const props = defineProps<{
  label: string
  layers: string[]
}>()

const drawn = computed(() => openedMark(props.layers))
</script>

<template>
  <svg
    role="img"
    :aria-label="label"
    :viewBox="drawn.viewBox"
    fill="none"
    stroke-linejoin="round"
    class="volume"
  >
    <polygon :points="drawn.sheet" class="volume-sheet" :stroke-width="drawn.stroke" />
    <polygon v-for="o in drawn.others" :key="o" :points="o" class="volume-other" />
    <polygon :points="drawn.found" class="volume-found" />
    <g v-for="l in drawn.layers" :key="l.label">
      <polygon :points="l.left" class="volume-left" />
      <polygon :points="l.right" class="volume-right" />
      <text :transform="l.text" class="volume-text">{{ l.label }}</text>
    </g>
    <text :transform="drawn.name" class="volume-text volume-name">index.aildb</text>
    <polyline
      :points="drawn.under"
      class="volume-under"
      :stroke-width="drawn.stroke"
      stroke-linecap="round"
    />
  </svg>
</template>

<style scoped>
.volume {
  display: block;
  width: 100%;
  height: auto;
}

.volume-sheet {
  fill: var(--aildb-surface);
  stroke: var(--aildb-accent);
}

.volume-under {
  stroke: var(--aildb-accent);
}

.volume-other {
  fill: var(--aildb-border-strong);
}

.volume-found {
  fill: var(--aildb-accent);
}

.volume-left {
  fill: var(--aildb-surface-alt);
}

.volume-right {
  fill: var(--aildb-surface-hover);
}

.volume-text {
  font-size: 18px;
  font-weight: 500;
  fill: var(--aildb-text);
}

.volume-name {
  font-family: var(--vp-font-family-mono);
  fill: var(--aildb-accent);
}
</style>
