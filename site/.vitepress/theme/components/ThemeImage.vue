<script setup lang="ts">
import { computed } from 'vue'
import { useData } from 'vitepress'
import { shot } from '../composables/shots'

const props = defineProps<{
  dark: string
  light?: string
  alt: string
  caption?: string
}>()

const { isDark } = useData()

const src = computed(() => {
  const chosen = !isDark.value && props.light ? props.light : props.dark
  return shot(chosen)
})
</script>

<template>
  <figure class="aildb-theme-figure">
    <div class="aildb-theme-frame">
      <img :src="src" :alt="alt" loading="lazy" />
    </div>
    <figcaption v-if="caption">{{ caption }}</figcaption>
  </figure>
</template>

<style scoped>
.aildb-theme-figure {
  margin: 24px 0;
}

.aildb-theme-frame {
  border-radius: 14px;
  overflow: hidden;
  border: 1px solid var(--aildb-border-strong);
  background: var(--aildb-surface);
  box-shadow: 0 12px 32px var(--aildb-shadow);
}

.aildb-theme-frame img {
  display: block;
  width: 100%;
  height: auto;
}

.aildb-theme-figure figcaption {
  margin-top: 10px;
  font-size: 0.85rem;
  color: var(--aildb-text-secondary);
  text-align: center;
}
</style>
