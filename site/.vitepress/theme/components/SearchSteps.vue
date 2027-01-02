<script setup lang="ts">
import { ref, computed, onMounted, onBeforeUnmount } from 'vue'
import { useData } from 'vitepress'
import { getLocaleKey } from '../i18n/ui'
import { ARCHITECTURE, MODES, STEPS } from '../i18n/architecture.mjs'
import { HEIGHT, INDEX, WIDTH, every, search } from '../composables/search-model.mjs'

// how long each step is shown, and the questions that are asked in turn until
// the reader places one
const SHOWN = { means: 1300, first: 1500, left: 1300, rest: 1500, result: 3000 }
const ASKED = [
  { x: 300, y: 250 },
  { x: 480, y: 150 },
  { x: 150, y: 140 },
  { x: 440, y: 260 },
]

const { lang } = useData()
const t = computed(() => ARCHITECTURE[getLocaleKey(lang.value)].search)

const root = ref<HTMLElement>()
const mode = ref('exact')
const filtered = ref(false)
const query = ref(ASKED[0])
const step = ref(STEPS.length - 1)
const playing = ref(false)
let placed = false
let asked = 0
let seen = false
let timer: ReturnType<typeof setTimeout> | undefined
let observer: IntersectionObserver | undefined

const kind = computed(() => (filtered.value ? 'md' : ''))
const found = computed(() => search(query.value, mode.value, kind.value))
const missed = computed(() => {
  const has = new Set(found.value.nearest.map((r) => r.id))
  return every(query.value, kind.value).filter((r) => !has.has(r.id)).length
})

// a search with probes has no second reading
const steps = computed(() => STEPS.filter((id) => id !== 'rest' || mode.value !== 'probes'))
const now = computed(() => STEPS[step.value])
const at = (name: string) => step.value >= STEPS.indexOf(name)

const said = computed(() => {
  if (now.value === 'result' && missed.value) return t.value.missed(missed.value)
  const one = t.value.say[now.value]
  return typeof one === 'string' ? one : one[mode.value]
})

// what was read until the step that is shown
const counts = computed(() => {
  if (!at('first')) return { groups: 0, integers: 0, vectors: 0 }
  return at('rest') ? found.value.all : found.value.first
})
const bound = computed(() => (at('rest') ? found.value.bound : at('first') ? found.value.begun : 0))

// the groups in the order they are taken: an exact search goes by how near a
// record of a group can be, the others by its mean
const groups = computed(() =>
  (mode.value === 'exact'
    ? [...found.value.groups].sort((a, b) => a.least - b.least || a.place - b.place)
    : found.value.groups
  ).map((g, i) => {
    const read = g.round === 0 ? at('first') : g.round > 0 && at('rest')
    return { ...INDEX.groups[g.group], place: i + 1, read, out: at('left') && g.round < 0 }
  }),
)

const result = computed(() => new Map(found.value.nearest.map((r, i) => [r.id, i + 1])))

const records = computed(() =>
  INDEX.records.map((r) => {
    const read = found.value.read.get(r.id)
    const isRead = read && (read.round === 0 ? at('first') : at('rest'))
    const state = r.removed ? 'removed' : isRead ? read.state : 'plain'
    return { ...r, state, rank: at('result') ? result.value.get(r.id) : undefined }
  }),
)

// the edges from the question: to the records whose vectors are read, and in
// the end to those of the result
const edges = computed(() =>
  now.value === 'means' || now.value === 'left'
    ? []
    : records.value.filter((r) => (at('result') ? r.rank : r.state === 'scored')),
)

const diamond = (x: number, y: number, r: number) => `${x},${y - r} ${x + r},${y} ${x},${y + r} ${x - r},${y}`

function wait() {
  clearTimeout(timer)
  if (playing.value && seen) timer = setTimeout(forward, SHOWN[now.value])
}

function forward() {
  const next = steps.value[steps.value.indexOf(now.value) + 1]
  if (!next && !placed) {
    asked = (asked + 1) % ASKED.length
    query.value = ASKED[asked]
  }
  step.value = next ? STEPS.indexOf(next) : 0
  wait()
}

function begin() {
  if (playing.value) step.value = 0
  wait()
}

function toggle() {
  playing.value = !playing.value
  wait()
}

function show(id: string) {
  playing.value = false
  clearTimeout(timer)
  step.value = STEPS.indexOf(id)
}

function choose(id: string) {
  mode.value = id
  if (now.value === 'rest' && id === 'probes') step.value = STEPS.indexOf('result')
  begin()
}

function place(event: MouseEvent) {
  const box = (event.currentTarget as SVGElement).getBoundingClientRect()
  placed = true
  query.value = {
    x: ((event.clientX - box.left) / box.width) * WIDTH,
    y: ((event.clientY - box.top) / box.height) * HEIGHT,
  }
  begin()
}

// it plays by itself while it is on the screen, but for who asked their system
// for less motion: they have the steps to press
onMounted(() => {
  playing.value = !window.matchMedia('(prefers-reduced-motion: reduce)').matches
  observer = new IntersectionObserver(
    ([entry]) => {
      const first = entry.isIntersecting && !seen && step.value === STEPS.length - 1
      seen = entry.isIntersecting
      if (first) begin()
      else wait()
    },
    { threshold: 0.4 },
  )
  if (root.value) observer.observe(root.value)
})

onBeforeUnmount(() => {
  clearTimeout(timer)
  observer?.disconnect()
})
</script>

<template>
  <div ref="root" class="steps-root">
    <div class="steps-bar">
      <div class="aildb-tabs" role="group" :aria-label="t.modesLabel">
        <button
          v-for="id in MODES"
          :key="id"
          type="button"
          class="aildb-tab"
          :class="{ active: mode === id, 'aildb-mono': id !== 'exact' }"
          :aria-pressed="mode === id"
          @click="choose(id)"
        >
          {{ t.modes[id] }}
        </button>
      </div>
      <label class="steps-filter"><input v-model="filtered" type="checkbox" @change="begin" /> {{ t.filter }}</label>
    </div>

    <svg class="steps-picture" :viewBox="`0 0 ${WIDTH} ${HEIGHT}`" role="img" :aria-label="t.picture" @click="place">
      <defs>
        <pattern id="steps-grid" width="32" height="32" patternUnits="userSpaceOnUse">
          <path d="M32 0H0V32" />
        </pattern>
      </defs>
      <rect class="grid" :width="WIDTH" :height="HEIGHT" fill="url(#steps-grid)" />
      <circle
        v-for="g in groups"
        :key="g.id"
        :class="['group', { read: g.read, out: g.out }]"
        :cx="g.x"
        :cy="g.y"
        :r="g.radius"
      />
      <g v-if="now === 'means' || now === 'left'" :key="`${now}-${query.x}-${query.y}-${mode}`">
        <line
          v-for="g in groups"
          :key="g.id"
          :class="['edge', now, { out: g.out }]"
          pathLength="1"
          :x1="query.x"
          :y1="query.y"
          :x2="g.x"
          :y2="g.y"
        />
      </g>
      <circle class="bound" :cx="query.x" :cy="query.y" :style="{ r: `${bound}px` }" />
      <line
        v-for="r in edges"
        :key="`${r.id}-${at('result')}`"
        :class="['edge', at('result') ? 'found-edge' : 'read-edge']"
        pathLength="1"
        :x1="query.x"
        :y1="query.y"
        :x2="r.x"
        :y2="r.y"
      />
      <template v-for="r in records" :key="r.id">
        <path v-if="r.state === 'removed'" class="removed" :d="`M${r.x - 3} ${r.y - 3}l6 6m0 -6l-6 6`" />
        <circle v-else-if="!r.rank" :class="['record', r.state]" :cx="r.x" :cy="r.y" :r="r.state === 'scored' ? 4.2 : 2.6" />
      </template>
      <g v-if="now === 'means'">
        <template v-for="g in groups" :key="g.id">
          <rect class="tag" :x="g.x - 12" :y="g.y - 9" width="24" height="18" rx="2" />
          <text class="tag-text" :x="g.x" :y="g.y + 4">{{ g.place }}</text>
        </template>
      </g>
      <template v-for="r in records" :key="r.id">
        <g v-if="r.rank">
          <polygon class="found" :points="diamond(r.x, r.y, 11)" />
          <text class="found-text" :x="r.x" :y="r.y + 4">{{ r.rank }}</text>
        </g>
      </template>
      <polygon class="query" :points="diamond(0, 0, 11)" :style="{ transform: `translate(${query.x}px, ${query.y}px)` }" />
    </svg>

    <div class="steps-line">
      <ol class="steps-list">
        <li v-for="id in steps" :key="id">
          <button
            type="button"
            :class="{ active: now === id, done: STEPS.indexOf(id) < step }"
            :aria-current="now === id ? 'step' : undefined"
            @click="show(id)"
          >
            {{ t.steps[id] }}
          </button>
        </li>
      </ol>
      <button type="button" class="steps-pause" @click="toggle">{{ playing ? t.pause : t.play }}</button>
    </div>

    <p class="steps-said">{{ said }}</p>

    <dl class="steps-counts">
      <div>
        <dt>{{ t.counts.groups }}</dt>
        <dd>{{ counts.groups }} {{ t.of }} {{ INDEX.groups.length }}</dd>
      </div>
      <div>
        <dt>{{ t.counts.integers }}</dt>
        <dd>{{ counts.integers }} {{ t.of }} {{ INDEX.records.length }}</dd>
      </div>
      <div>
        <dt>{{ t.counts.vectors }}</dt>
        <dd>{{ counts.vectors }} {{ t.of }} {{ INDEX.records.length }}</dd>
      </div>
    </dl>

    <ul class="steps-legend">
      <li><i class="is-found" />{{ t.legend.query }}</li>
      <li><i class="is-scored" />{{ t.legend.read }}</li>
      <li><i class="is-bounded" />{{ t.legend.bounded }}</li>
      <li v-if="filtered"><i class="is-filtered" />{{ t.legend.filtered }}</li>
      <li><i class="is-removed">×</i>{{ t.legend.removed }}</li>
      <li class="steps-place">{{ t.place }}</li>
    </ul>
  </div>
</template>

<style scoped>
.steps-root {
  margin: 24px 0;
}

.steps-bar,
.steps-line {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 0 24px;
}

.steps-filter {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  min-height: 44px;
  font-size: 14px;
  color: var(--aildb-text-secondary);
}

.steps-filter input {
  accent-color: var(--aildb-accent);
}

.steps-picture {
  display: block;
  width: 100%;
  height: auto;
  border: 1px solid var(--aildb-border);
  border-radius: 4px;
  background: var(--aildb-surface);
  cursor: crosshair;
}

#steps-grid path {
  fill: none;
  stroke: var(--aildb-border);
  stroke-width: 0.6;
  opacity: 0.6;
}

.group {
  fill: transparent;
  stroke: var(--aildb-border-strong);
  transition: stroke 0.35s, fill 0.35s, opacity 0.35s;
}

.group.read {
  fill: var(--aildb-success-soft);
  stroke: var(--aildb-success);
  stroke-width: 1.5;
}

.group.out {
  stroke-dasharray: 3 4;
  opacity: 0.4;
}

/* an edge is drawn from the question outwards */
.edge {
  stroke: var(--aildb-accent);
  stroke-width: 1.1;
  stroke-dasharray: 1;
  animation: draw 0.6s ease-out both;
}

.edge.left {
  animation: none;
}

.edge.left.out {
  animation: fade 0.7s ease-out both;
}

.edge.read-edge {
  stroke: var(--aildb-success);
  stroke-width: 1.3;
}

.edge.found-edge {
  stroke-width: 2;
}

@keyframes draw {
  from {
    stroke-dashoffset: 1;
  }
  to {
    stroke-dashoffset: 0;
  }
}

@keyframes fade {
  from {
    opacity: 1;
  }
  to {
    opacity: 0;
  }
}

.bound {
  fill: var(--aildb-accent-soft);
  stroke: var(--aildb-accent);
  stroke-width: 1.6;
  transition: r 0.6s ease-out;
}

.record {
  fill: var(--aildb-border-strong);
  transition: fill 0.35s;
}

.record.scored {
  fill: var(--aildb-success);
}

.record.bounded {
  fill: var(--aildb-text-muted);
}

.record.filtered {
  fill: none;
  stroke: var(--aildb-border-strong);
}

.removed {
  fill: none;
  stroke: var(--aildb-danger);
  stroke-width: 1.4;
}

.tag {
  fill: var(--aildb-surface);
  stroke: var(--aildb-border-strong);
}

.tag-text,
.found-text {
  font-family: var(--vp-font-family-mono);
  font-size: 12px;
  text-anchor: middle;
  fill: var(--aildb-text);
}

.found-text {
  font-size: 11px;
  fill: var(--aildb-accent-text);
}

.found,
.query {
  fill: var(--aildb-accent);
  stroke: var(--aildb-surface);
  stroke-width: 1.5;
}

.query {
  stroke: var(--aildb-text);
  stroke-width: 2;
  transition: transform 0.5s ease-in-out;
}

.steps-root .steps-list {
  display: flex;
  overflow-x: auto;
  min-width: 0;
  margin: 0;
  padding: 0;
  list-style: none;
}

.steps-root .steps-list li {
  flex: none;
  margin: 0;
}

.steps-list button,
.steps-pause {
  min-height: 44px;
  font-size: 14px;
  white-space: nowrap;
  color: var(--aildb-text-secondary);
}

.steps-list button {
  margin-right: 20px;
  border-bottom: 2px solid transparent;
}

.steps-list button:hover,
.steps-pause:hover {
  color: var(--aildb-text);
}

.steps-list button.done {
  color: var(--aildb-text);
}

.steps-list button.active {
  border-bottom-color: var(--aildb-accent);
  font-weight: 500;
  color: var(--aildb-accent);
}

.steps-root .steps-said {
  min-height: 26px;
  margin: 10px 0 0;
  font-size: 17px;
  line-height: 26px;
}

.steps-counts {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 12px 20px;
  margin: 14px 0 0;
  padding-top: 12px;
  border-top: 1px solid var(--aildb-border);
}

.steps-counts dt {
  font-size: 13px;
  color: var(--aildb-text-secondary);
}

.steps-counts dd {
  margin: 2px 0 0;
  font-family: var(--vp-font-family-mono);
  font-size: 15px;
}

.steps-root .steps-legend {
  display: flex;
  flex-wrap: wrap;
  gap: 4px 20px;
  margin: 14px 0 0;
  padding: 0;
  list-style: none;
  font-size: 13px;
  color: var(--aildb-text-secondary);
}

.steps-root .steps-legend li {
  display: inline-flex;
  align-items: center;
  gap: 7px;
  margin: 0;
}

.steps-legend i {
  width: 9px;
  height: 9px;
  border-radius: 50%;
  font-style: normal;
  line-height: 9px;
}

.steps-legend .is-found {
  border-radius: 0;
  background: var(--aildb-accent);
  transform: rotate(45deg);
}

.is-scored {
  background: var(--aildb-success);
}

.is-bounded {
  background: var(--aildb-text-muted);
}

.is-filtered {
  border: 1px solid var(--aildb-border-strong);
}

.is-removed {
  font-size: 17px;
  color: var(--aildb-danger);
}

.steps-root button:focus-visible {
  outline: 2px solid var(--aildb-accent);
  outline-offset: 2px;
}

@media (max-width: 640px) {
  .steps-root .steps-said {
    min-height: 78px;
  }

  .steps-root .steps-list {
    flex-wrap: wrap;
  }

  .steps-list button {
    min-height: 36px;
    margin-right: 16px;
  }
}

@media (prefers-reduced-motion: reduce) {
  .edge,
  .group,
  .record,
  .bound,
  .query {
    animation: none;
    transition: none;
  }

  .edge.left.out {
    animation: none;
    opacity: 0;
  }
}
</style>
