// Seconds in each phase. A cycle is a complete round, including both sides.
const practices = [
  {
    name: 'Sama Vṛtti',
    label: 'Equal breathing',
    pattern: [4, 0, 4, 0],
    guide:
      'Sit upright with your shoulders loose. Breathe in gently through your nose, then breathe out for the same count. Let one breath flow into the next.',
  },
  {
    name: 'Anulom Vilom',
    label: 'Alternate nostril breathing',
    pattern: [4, 0, 4, 0],
    alternate: true,
    guide:
      'Rest your left hand. With your right thumb, gently close your right nostril and inhale left. Close the left nostril with your ring finger, release the thumb and exhale right. Inhale right, then exhale left. Both sides make one cycle. Skip this if your nose is blocked.',
  },
  {
    name: 'Bhrāmarī',
    label: 'Humming bee breath',
    pattern: [4, 0, 6, 0],
    hum: true,
    guide:
      'Inhale gently through your nose. Keep your lips together and jaw relaxed. Hum softly as you breathe out. Stop before you run out of air. Skip this practice if you have a nose or ear infection.',
  },
  {
    name: 'Long exhale',
    label: 'Extended breathing out',
    pattern: [4, 0, 6, 0],
    guide:
      'Take a gentle breath in, then let the air out a little more slowly. Shorten the count whenever you need to.',
  },
  {
    name: 'Resonance',
    label: 'Slow, even breathing',
    pattern: [5.5, 0, 5.5, 0],
    guide:
      'Breathe softly in and out for an even five and a half seconds each. The count is a suggested pace. Use a shorter rhythm if this feels slow.',
  },
  {
    name: 'Sama Vṛtti · Box Breath', label: 'Box breathing · 4-4-4-4', pattern: [4, 4, 4, 4],
    guide: 'Inhale, hold, exhale and pause for four counts each. Skip holds if uncomfortable.',
  },
  {
    name: '4-7-8 Wind-Down · Viṣama Vṛtti', label: '4-7-8 breathing', pattern: [4, 7, 8, 0],
    guide: 'Breathe in for four, hold for seven, then breathe out gently for eight. Never force the hold or exhale.',
  },
  // These share their instructions with the matching entry in Explore.
  { name: 'Triangle breath', label: 'Inhale, hold, exhale evenly', pattern: [4, 4, 4, 0], entry: 'triangle' },
  { name: 'One · one · two', label: 'Exhale twice as long', pattern: [4, 4, 8, 0], entry: 'one-one-two' },
  { name: 'Chandra Bhedī', label: 'In left, out right', pattern: [4, 0, 6, 0], sides: ['left', 'right'], entry: 'chandra-bhedi' },
  { name: 'Sūrya Bhedī', label: 'In right, out left', pattern: [4, 0, 6, 0], sides: ['right', 'left'], entry: 'surya-bhedi' },
  { name: 'Ujjāyī', label: 'Ocean breath', pattern: [4, 0, 6, 0], entry: 'ujjayi' },
  { name: 'Śītalī', label: 'Cooling breath', pattern: [4, 0, 6, 0], entry: 'shitali' },
  { name: 'Śītkārī', label: 'Hissing breath', pattern: [4, 0, 6, 0], entry: 'shitkari' },
  { name: 'Deep yogic breath', label: 'Belly, ribs, collarbones', pattern: [5, 0, 5, 0], entry: 'deep-breath' },
]
const archivedNames = { 5: 'Box breathing', 6: '4–7–8' }
const caution =
  'Sit somewhere safe. Never practise while driving or in water. If pregnant, lactating, managing heart, blood pressure or abdominal conditions, or recovering from surgery, keep Hold-free mode on and consult a clinician or qualified teacher. Stop if dizzy, breathless or uncomfortable. Return to ordinary breathing. Seek medical help for severe or persistent symptoms.'
const custom = {
  name: 'Custom rhythm',
  label: 'Your own timing',
  guide: 'Let each breath stay light. Return to Studio to change the length of any phase.',
}

// Inhale, hold in, exhale, hold out. Shortest and longest seconds a person can choose.
const ranges = [[1, 12], [0, 12], [1, 16], [0, 10]]
const holds = (pattern) => pattern[1] > 0 || pattern[3] > 0
const span = (pattern) => pattern.reduce((sum, n) => sum + n, 0)
function validPattern(v) {
  return (
    Array.isArray(v) &&
    v.length === 4 &&
    ranges.every(([min, max], i) => typeof v[i] === 'number' && Number.isInteger(2 * v[i]) && v[i] >= min && v[i] <= max)
  )
}
// Rhythms with holds stop at 30 minutes or 60 cycles, whichever comes first.
function limit(c) {
  if (!holds(c.pattern)) return 99
  return c.mode === 'minutes' ? 30 : Math.min(60, Math.floor(1800 / span(c.pattern)))
}
function validRhythm(c) {
  return !!(
    c &&
    Number.isInteger(c.id) &&
    c.id >= -1 &&
    c.id < practices.length &&
    ['minutes', 'cycles'].includes(c.mode) &&
    (c.ramp === undefined || c.ramp === false) &&
    validPattern(c.pattern) &&
    (c.id === -1 || practices[c.id].pattern.every((n, i) => c.pattern[i] === n)) &&
    Number.isInteger(c.target) &&
    c.target >= 1 &&
    c.target <= limit(c)
  )
}
// The easy in and out of any rhythm. It no longer matches a named practice, so it becomes a custom one.
const holdFree = (config) =>
  holds(config.pattern) ? { ...config, id: -1, pattern: [config.pattern[0], 0, config.pattern[2], 0] } : config
function advice(pattern) {
  if (span(pattern) < 5) return 'Very short counts can leave you light-headed. Keep each breath small and slow down if you need to.'
  return holds(pattern) || span(pattern) > 20
    ? 'Keep holds light. Never strain, flare your nostrils or tense your face.'
    : ''
}
// One easier notch. Long holds shorten to four, then leave. After that the breath itself shortens.
// Counts never drop below three, because faster breathing is not easier.
function stepDown(pattern) {
  const [a, , c, d] = pattern
  if (holds(pattern)) {
    if (d && Math.max(...pattern) > 4) return pattern.map((n) => Math.min(n, 4))
    return [a, 0, Math.min(c, Math.max(a, 3)), 0]
  }
  const ease = (n) => Math.max(Math.min(n, 3), Math.floor(n * 1.5) / 2)
  const next = [ease(a), 0, ease(c), 0]
  return next[0] < a || next[2] < c ? next : null
}
// Each pair of nostrils is one breath. Most practices use a single breath per cycle.
function sidesOf(technique) {
  return technique.alternate ? [['left', 'right'], ['right', 'left']] : [technique.sides || ['', '']]
}
function addCycle(phases, time, cycle, pattern, sides, hum) {
  for (const pair of sides)
    pattern.forEach((seconds, kind) => {
      if (!seconds) return
      phases.push({ start: time, end: time + seconds, kind, cycle, nostril: pair[kind >> 1], hum: hum && kind === 2 })
      time += seconds
    })
  return time
}
function buildPlan(config) {
  if (!validRhythm(config)) throw new RangeError('Choose a supported breathing rhythm')
  const technique = practices[config.id] || custom
  const phases = []
  let time = 0,
    cycles = 0
  const until = config.mode === 'minutes' ? config.target * 60 : 0
  const sides = sidesOf(technique)
  // A minute target finishes the current full round, including the return side.
  while (until ? time < until : cycles < config.target)
    time = addCycle(phases, time, ++cycles, config.pattern, sides, !!technique.hum)
  return { phases, cycles, duration: time, pattern: [...config.pattern], sides, until }
}
// Move a running session to an easier rhythm. Breaths already taken stay in place, so no time is lost.
// The person gets a few seconds to breathe out, then the remaining sets or rounds continue.
const EASE = 4
function stepPlan(plan, seconds) {
  const index = position(plan, seconds)
  const now = plan.phases[index]
  // The opening rounds of a deeper lesson carry their own counts.
  const usual = now?.pattern || plan.pattern
  const pattern = usual && stepDown(usual)
  if (!pattern || !now || now.kind === 4) return null
  const phases = plan.phases.slice(0, index)
  if (seconds > now.start) phases.push({ ...now, end: seconds })
  const from = fullness(now, seconds)
  let time = seconds + EASE,
    cycle = now.cycle - 1
  phases.push({ start: seconds, end: time, kind: 4, cycle: now.cycle, nostril: '', hum: false, cue: 'Breathe', from })
  const hum = plan.phases.some((s) => s.hum)
  const length = span(pattern) * plan.sides.length
  const add = () => {
    const first = phases.length
    time = addCycle(phases, time, ++cycle, pattern, plan.sides, hum)
    if (plan.voice) for (const s of phases.slice(first)) s.sound = s.kind === 2 ? plan.voice(cycle) : ''
  }
  const rests = plan.phases.slice(index).filter((s) => s.kind === 4)
  for (const rest of rests) {
    while (time + length <= rest.start) add()
    if (time < rest.end) phases.push({ ...rest, start: time })
    time = Math.max(time, rest.end)
  }
  if (!rests.length) while (plan.until ? time < plan.until : cycle < plan.cycles) add()
  return { ...plan, phases, pattern, cycles: Math.max(cycle, now.cycle), duration: time }
}
function position(plan, seconds) {
  const steps = plan.phases
  let lo = 0,
    hi = steps.length
  while (lo < hi) {
    const mid = (lo + hi) >> 1
    if (steps[mid].end <= seconds) lo = mid + 1
    else hi = mid
  }
  return lo
}
function fullness(step, t) {
  const x = Math.min(1, Math.max(0, (t - step.start) / (step.end - step.start)))
  const curve = x * x * (3 - 2 * x)
  return [curve, 1, 1 - curve, 0, (step.from || 0) * (1 - curve)][step.kind]
}
// Saved rhythms live only on this device. Read them back as if a stranger wrote them.
const tags = ['Calm', 'Focus', 'Energy', 'Sleep', 'Traditional']
const SAVED_MAX = 50
const cleanName = (value) => (typeof value === 'string' ? Array.from(value.trim()).slice(0, 40).join('').trim() : '')
function readSaved(raw) {
  const list = [],
    seen = new Set()
  for (const item of Array.isArray(raw) ? raw : []) {
    if (list.length === SAVED_MAX) break
    const name = cleanName(item?.name)
    if (!name || typeof item.key !== 'string' || !item.key || item.key.length > 40 || seen.has(item.key) || !validRhythm(item)) continue
    seen.add(item.key)
    const { key, id, target, mode } = item
    list.push({ key, name, tag: tags.includes(item.tag) ? item.tag : 'Calm', pinned: item.pinned === true, id, pattern: [...item.pattern], target, mode })
  }
  return list
}
if (typeof module !== 'undefined')
  module.exports = { practices, buildPlan, position, fullness, validRhythm, limit, advice, stepDown, stepPlan, holdFree, readSaved, tags }
