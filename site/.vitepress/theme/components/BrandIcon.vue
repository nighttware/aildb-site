<script setup lang="ts">
defineProps<{
  name: string
  size?: number
}>()
</script>

<template>
  <svg
    :width="size || 18"
    :height="size || 18"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    stroke-width="1.9"
    stroke-linecap="square"
    stroke-linejoin="miter"
    aria-hidden="true"
    class="aildb-icon"
  >
    <template v-if="name === 'copy'">
      <rect x="9" y="9" width="11" height="11" />
      <polyline points="6,15 4.5,15 4.5,4.5 15,4.5 15,6" />
    </template>
    <template v-else-if="name === 'check'">
      <polyline points="5,12.5 10,17.5 19.5,7" />
    </template>
    <template v-else-if="name === 'chevron-down'">
      <polyline points="6,9 12,15 18,9" />
    </template>
  </svg>
</template>

<style scoped>
.aildb-icon {
  flex-shrink: 0;
  display: inline-block;
  vertical-align: middle;
}
</style>
