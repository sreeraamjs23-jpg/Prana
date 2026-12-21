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
]
const archivedNames = { 5: 'Box breathing', 6: '4–7–8' }
const caution =
  'Sit somewhere safe. Never practise while driving or in water. If pregnant, recovering from surgery or managing a medical condition, ask a clinician about paced breathing. Stop if dizzy, breathless or uncomfortable. Return to ordinary breathing. Seek medical help for severe or persistent symptoms.'
const custom = {
  name: 'Custom rhythm',
  label: 'Your own timing',
  guide: 'Let each breath stay light. Return to Studio to change the length of any phase.',
}

// Keep the old four-slot format readable. Only the two named classics allow pauses.
function validRhythm(c) {
  if (
    !c ||
    !Number.isInteger(c.id) ||
    c.id < -1 ||
    c.id >= practices.length ||
    !Number.isInteger(c.target) ||
    c.target < 1 ||
    c.target > 99 ||
    (c.id >= 5 && (c.mode !== 'cycles' || c.target > 4)) ||
    !['minutes', 'cycles'].includes(c.mode) ||
    (c.ramp !== undefined && c.ramp !== false)
  )
    return false
  const v = c.pattern
  if (!Array.isArray(v) || v.length !== 4) return false
  if (c.id !== -1) return practices[c.id].pattern.every((n, i) => v[i] === n)
  if (v[1] !== 0 || v[3] !== 0) return false
  return [v[0], v[2]].every((n) => typeof n === 'number' && Number.isInteger(2 * n) && n >= 3 && n <= 6)
}
function buildPlan(config) {
  if (!validRhythm(config)) throw new RangeError('Choose a supported breathing rhythm')
  const technique = practices[config.id] || custom
  const phases = []
  let time = 0,
    cycles = 0
  const limit = config.mode === 'minutes' ? config.target * 60 : Infinity
  while (time < limit && (Number.isFinite(limit) || cycles < config.target)) {
    for (let side = 0; side < (technique.alternate ? 2 : 1); side++) {
      config.pattern.forEach((base, kind) => {
        if (!base) return
        const seconds = base
        const nostril = technique.alternate ? ['left', 'right'][(side + Number(kind === 2)) % 2] : ''
        phases.push({
          start: time,
          end: time + seconds,
          kind,
          cycle: cycles + 1,
          nostril,
          hum: !!technique.hum && kind === 2,
        })
        time += seconds
      })
    }
    cycles++
  }
  // A minute target finishes the current full round, including the return side.
  return { phases, cycles, duration: time }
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
  return [curve, 1, 1 - curve, 0, 0][step.kind]
}
if (typeof module !== 'undefined') module.exports = { practices, buildPlan, position, fullness }
