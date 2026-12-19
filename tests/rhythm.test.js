const test = require('node:test')
const assert = require('node:assert/strict')
const { practices, buildPlan, position, fullness } = require('../app/src/main/assets/rhythm.js')
function plan(id, options = {}) {
  return buildPlan({ id, pattern: practices[id].pattern, target: 10, mode: 'cycles', ...options })
}
test('No holds in the starting practice, exactly 80 seconds', () => {
  const p = plan(0)
  assert.equal(p.duration, 80)
  assert.deepEqual(
    p.phases.map((x) => x.kind),
    Array(10).fill([0, 2]).flat(),
  )
})
test('Correct phase after a delayed frame or exact boundary', () => {
  const p = plan(0)
  assert.deepEqual(
    [0, 3.999, 4, 11, 53.3, 79.999, 80].map((t) => position(p, t)),
    [0, 0, 1, 2, 13, 19, 20],
  )
})
test('One complete round includes both nostrils in both directions', () => {
  const p = plan(1, { target: 1 })
  assert.equal(p.duration, 16)
  assert.deepEqual(
    p.phases.map((s) => [s.kind, s.nostril]),
    [
      [0, 'left'],
      [2, 'right'],
      [0, 'right'],
      [2, 'left'],
    ],
  )
})
test('Humming belongs on the out-breath only', () => {
  assert.deepEqual(
    plan(2, { target: 1 }).phases.map((s) => s.hum),
    [false, true],
  )
})
test('Each guide is continuous through holds, skipped phases and cycle boundaries', () => {
  for (const id of practices.keys()) {
    const p = plan(id)
    p.phases.forEach((step, i) => {
      if (!i) return
      const last = p.phases[i - 1]
      assert.equal(step.start, last.end)
      assert.equal(fullness(step, step.start), fullness(last, last.end))
    })
  }
})
test('Minute targets complete both sides, fractional durations stay exact', () => {
  assert.equal(plan(1, { mode: 'minutes', target: 1 }).duration, 64)
  assert.equal(plan(4, { target: 99 }).duration, 1089)
  assert.equal(position(plan(4), 5.5), 1)
})
test('Progressive mode never adds an unrequested hold and caps at 12s', () => {
  const p = plan(0, { ramp: true, target: 60 })
  assert.equal(p.phases.length, 120)
  assert.equal(p.phases[7].end - p.phases[7].start, 5)
  assert.equal(p.phases.at(-1).end - p.phases.at(-1).start, 12)
})
