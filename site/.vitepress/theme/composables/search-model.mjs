// A search of aildb over points of a plane, by the rules of its format
// (docs/format.md of aildb, "Scores"), for the picture of the page on its
// architecture. The measure is `l2` and the dimension 2, so that what is drawn
// is what is computed: the nearest records are those inside a circle. Nothing
// here is a figure of a run: the counts are of these points.

export const WIDTH = 640
export const HEIGHT = 400
export const LIMIT = 5
export const PROBES = 3
export const RECALL = 0.95

// where the records lie: about these places, by draws that are the same on
// every page
const PLACES = [
  [92, 84], [196, 62], [318, 74], [436, 58], [556, 96],
  [70, 206], [178, 180], [290, 196], [410, 176], [530, 214],
  [112, 322], [240, 318], [374, 308], [506, 332],
]
const EACH = 14
const KINDS = ['md', 'rs', 'pdf']
const TAKEN_OUT = new Set([17, 64, 101, 103, 150])

function draws(seed) {
  let x = seed
  return () => {
    x = (Math.imul(x, 1664525) + 1013904223) >>> 0
    return x / 4294967296
  }
}

const square = (a, b) => (a.x - b.x) ** 2 + (a.y - b.y) ** 2
const sum = (all, of) => all.reduce((n, one) => n + of(one), 0)

/** The records, and the groups with what the file has of each: its mean, its
 *  radius and its spread. A record is of the group whose mean is nearest. */
function build() {
  const next = draws(7)
  const bell = () => (next() + next() + next() - 1.5) / 1.5
  const within = (most, x) => Math.min(most - 10, Math.max(10, x))
  const records = PLACES.flatMap(([x, y]) =>
    Array.from({ length: EACH }, () => ({ x: within(WIDTH, x + bell() * 92), y: within(HEIGHT, y + bell() * 84) })),
  ).map((at, id) => ({ id, ...at, kind: KINDS[id % KINDS.length], removed: TAKEN_OUT.has(id) }))
  let means = PLACES.map(([x, y]) => ({ x, y }))
  for (let round = 0; round < 8; round += 1) {
    for (const r of records) {
      const far = means.map((m) => square(m, r))
      r.group = far.indexOf(Math.min(...far))
    }
    means = means.map((m, group) => {
      const own = records.filter((r) => r.group === group)
      return { x: sum(own, (r) => r.x) / own.length, y: sum(own, (r) => r.y) / own.length }
    })
  }
  const groups = means.map((mean, id) => {
    const own = records.filter((r) => r.group === id)
    return {
      id,
      ...mean,
      radius: Math.sqrt(Math.max(...own.map((r) => square(r, mean)))),
      spread: sum(own, (r) => square(r, mean)) / own.length,
    }
  })
  // the integers of 8 bits: the scale is the largest magnitude of an element,
  // an element is counted from the middle of the picture
  const scale = Math.max(...records.flatMap((r) => [Math.abs(r.x - WIDTH / 2), Math.abs(r.y - HEIGHT / 2)]))
  const step = scale / 127
  for (const r of records) {
    r.ix = Math.round((r.x - WIDTH / 2) / step) * step + WIDTH / 2
    r.iy = Math.round((r.y - HEIGHT / 2) / step) * step + HEIGHT / 2
  }
  return { records, groups, slack: Math.sqrt(2) * (scale / 254) * 1.001 }
}

export const INDEX = build()

const byMean = (query) =>
  INDEX.groups
    .map((g) => ({ group: g.id, mean: Math.sqrt(square(g, query)) }))
    .sort((a, b) => a.mean - b.mean || a.group - b.group)

/** What a build measures: with so many probes, the share of the ten nearest
 *  records of a record that are in the groups these take. */
function measured() {
  const queries = INDEX.records.filter((_, i) => i % Math.floor(INDEX.records.length / 64) === 0).slice(0, 64)
  const places = queries.flatMap((q) => {
    const order = byMean(q).map((g) => g.group)
    return [...INDEX.records]
      .sort((a, b) => square(a, q) - square(b, q) || a.id - b.id)
      .slice(0, 10)
      .map((r) => order.indexOf(r.group))
  })
  return [1, 2, 3, 4, 6, 8, 12, 14].map((probes) => [
    probes,
    places.filter((p) => p < probes).length / places.length,
  ])
}

export const TABLE = measured()

/**
 * The search for the `LIMIT` nearest of `query`.
 * `mode` is `exact`, `recall` or `probes`, and `kind` the field a filter asks
 * for, or nothing.
 */
export function search(query, mode, kind = '') {
  const ranked = byMean(query)
  const groups = ranked.map(({ group, mean }, place) => {
    const { radius, spread } = INDEX.groups[group]
    return {
      group,
      place,
      mean,
      // no record of the group is nearer than this
      least: Math.max(0, mean - radius),
      // where a search by recall expects its records, squared, and how much
      // they differ in that
      expected: mean * mean + spread,
      scale: 2 * mean * Math.sqrt(spread),
      round: -1,
    }
  })
  const live = (g) => INDEX.records.filter((r) => r.group === g.group && !r.removed)
  const read = new Map()
  let nearest = []
  const bound = () => (nearest.length < LIMIT ? Infinity : nearest[LIMIT - 1].far)

  // the records of some groups: bounded from their integers, and those that
  // can be among the nearest scored from their vectors
  const run = (of, round) => {
    const known = bound()
    const passed = of.flatMap(live).filter((r) => {
      const passes = !kind || r.kind === kind
      if (!passes) read.set(r.id, { round, state: 'filtered' })
      return passes
    })
    const bounded = passed.map((r) => {
      const d = Math.sqrt((r.ix - query.x) ** 2 + (r.iy - query.y) ** 2)
      return { r, lo: d - INDEX.slack, hi: d + INDEX.slack }
    })
    const mosts = bounded.map((b) => b.hi).sort((a, b) => a - b)
    const cut = Math.min(known, mosts[LIMIT - 1] ?? Infinity)
    const scored = []
    for (const { r, lo } of bounded) {
      const state = lo <= cut ? 'scored' : 'bounded'
      read.set(r.id, { round, state })
      if (state === 'scored') scored.push({ id: r.id, group: r.group, far: Math.sqrt(square(r, query)) })
    }
    for (const g of of) g.round = round
    nearest = [...nearest, ...scored].sort((a, b) => a.far - b.far || a.id - b.id).slice(0, LIMIT)
    return passed.length
  }

  let first
  if (mode === 'probes') {
    first = groups.slice(0, PROBES)
  } else if (mode === 'recall') {
    const few = Math.min(6, Math.floor(groups.length / 8))
    const table = (TABLE.find(([, share]) => share >= RECALL) ?? [groups.length])[0]
    first = groups.slice(0, Math.max(table, few))
  } else {
    // in the order of their bounds, until they hold as many as are asked for
    const order = [...groups].sort((a, b) => a.least - b.least || a.place - b.place)
    first = []
    let held = 0
    for (const g of order) {
      if (held >= LIMIT && g.least > 0) break
      first.push(g)
      held += live(g).length
    }
  }
  run(first, 0)
  const begun = bound()

  if (mode === 'exact') {
    run(groups.filter((g) => g.round < 0 && g.least <= begun), 1)
  } else if (mode === 'recall') {
    const floor = Math.min(1, Math.sqrt(Math.log(INDEX.records.length) / 2))
    for (let round = 1, step = 64; ; round += 1, step *= 2) {
      const shares = nearest.map((n) => {
        const g = groups.find((one) => one.group === n.group)
        return (g.expected - n.far ** 2) / g.scale
      })
      const share = Math.min(1, 1.1 * Math.max(floor, ...shares))
      const nearestOf = (g) => g.expected - share * g.scale
      const can = groups
        .filter((g) => g.round < 0 && nearestOf(g) <= bound() ** 2)
        .sort((a, b) => nearestOf(a) - nearestOf(b))
        .slice(0, step)
      if (!can.length) break
      const last = nearest[LIMIT - 1]?.id
      const passed = run(can, round)
      // a step that changed none of the nearest ends it
      if (last !== undefined && nearest[LIMIT - 1]?.id === last && passed > 0) break
    }
  }

  const states = [...read.values()]
  const count = (round, ...of) => states.filter((s) => s.round <= round && of.includes(s.state)).length
  const counts = (round) => ({
    groups: groups.filter((g) => g.round >= 0 && g.round <= round).length,
    integers: count(round, 'bounded', 'scored'),
    vectors: count(round, 'scored'),
  })
  return { groups, read, nearest, begun, bound: bound(), first: counts(0), all: counts(Infinity) }
}

/** The records that are the nearest, found by reading every one. */
export function every(query, kind = '') {
  return INDEX.records
    .filter((r) => !r.removed && (!kind || r.kind === kind))
    .map((r) => ({ id: r.id, far: Math.sqrt(square(r, query)) }))
    .sort((a, b) => a.far - b.far || a.id - b.id)
    .slice(0, LIMIT)
}
