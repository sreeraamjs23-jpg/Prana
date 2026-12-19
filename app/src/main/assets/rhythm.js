// Seconds in each phase. A cycle is a complete round, including both sides.
const practices = [
  {
    name: 'Sama Vritti',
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
    name: 'Box breathing',
    label: 'Four equal phases',
    pattern: [4, 4, 4, 4],
    guide: 'Breathe in, pause, breathe out, then rest. Only pause if it feels easy.',
  },
  {
    name: '4–7–8',
    label: 'Extended hold and exhale',
    pattern: [4, 7, 8, 0],
    guide:
      'Inhale gently, pause without strain, then exhale slowly. Choose Sama Vritti instead if long pauses are unfamiliar.',
  },
]
const caution =
  'Breathe comfortably. Skip holds if unsure. Stop and breathe normally if you feel dizzy or short of breath.'
const custom = {
  name: 'Custom rhythm',
  label: 'Your own timing',
  guide: 'Let each breath stay light. Return to Studio to change the length of any phase.',
}

function buildPlan(config) {
  const technique = practices[config.id] || custom
  const phases = []
  let time = 0,
    cycles = 0
  const limit = config.mode === 'minutes' ? config.target * 60 : Infinity
  while (time < limit && (Number.isFinite(limit) || cycles < config.target)) {
    const bonus = config.ramp ? Math.floor(cycles / 3) : 0
    for (let side = 0; side < (technique.alternate ? 2 : 1); side++) {
      config.pattern.forEach((base, kind) => {
        if (!base) return
        const seconds = kind === 1 || kind === 2 ? Math.min(12, base + bonus) : base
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
  return [curve, 1, 1 - curve, 0][step.kind]
}
if (typeof module !== 'undefined') module.exports = { practices, buildPlan, position, fullness }
