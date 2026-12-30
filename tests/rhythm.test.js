const test = require('node:test')
const assert = require('node:assert/strict')
const { practices, buildPlan, position, fullness, validRhythm, limit, stepDown, stepPlan, holdFree, advice, readSaved, tags } = require('../app/src/main/assets/rhythm.js')
function plan(id, options = {}) {
  return buildPlan({ id, pattern: practices[id].pattern, target: practices[id].pattern[1] ? 3 : 10, mode: 'cycles', ...options })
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
test('Each guide is continuous through skipped phases and cycle boundaries', () => {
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
test('presets stay exact, and ramps or malformed rhythms stay blocked', () => {
  assert.deepEqual(plan(5,{target:1}).phases.map(s=>s.end), [4,8,12,16])
  assert.deepEqual(plan(6,{target:1}).phases.map(s=>s.end), [4,11,19])
  for (const id of [0,1,2,3,4]) assert.ok(plan(id).phases.every((s) => [0, 2].includes(s.kind)))
  for (const overrides of [
    { id: 5 },
    { id: 6 },
    { id: practices.length },
    { ramp: true },
    { target: Infinity },
    { target: 100 },
    { mode: 'bad' },
    { pattern: [6, 0, 6, 0] },
    ...[
      [0.5, 0, 3, 0],
      [12.5, 0, 4, 0],
      [4, 12.5, 4, 0],
      [4, 0, 16.5, 0],
      [4, 0, 4, 10.5],
      [4, -1, 4, 0],
      [4, '4', 4, 0],
      [NaN, 0, 4, 0],
      [Infinity, 0, 4, 0],
      [0, 0, 0, 0],
      [3, 0, 3.1, 0],
      [4, null, 4, 0],
      [4, 0, 4],
      [],
    ].map((pattern) => ({ id: -1, pattern })),
  ]) {
    assert.throws(() => plan(0, overrides), RangeError, JSON.stringify(overrides))
  }
  assert.equal(plan(0, { id: -1, pattern: [3, 0, 5.5, 0], target: 1 }).duration, 8.5)
})
test('people can choose all four phases, and holds run for at most 30 minutes or 60 cycles', () => {
  const own = (pattern, target, mode = 'cycles') => ({ id: -1, pattern, target, mode })
  assert.deepEqual(buildPlan(own([12, 12, 16, 10], 1)).phases.map((s) => [s.kind, s.end]), [[0, 12], [1, 24], [2, 40], [3, 50]])
  assert.equal(buildPlan(own([1, 0, 1, 0], 1)).duration, 2)
  assert.equal(limit(own([4, 0, 4, 0], 1)), 99)
  assert.equal(limit(own([4, 4, 4, 4], 1)), 60)
  assert.equal(limit(own([4, 4, 4, 4], 1, 'minutes')), 30)
  assert.equal(limit(own([12, 12, 16, 10], 1)), 36)
  for (const id of [5, 6]) {
    assert.equal(plan(id, { target: 60 }).cycles, 60)
    assert.ok(plan(id, { target: 30, mode: 'minutes' }).duration >= 1800)
    assert.throws(() => plan(id, { target: 61 }), RangeError)
    assert.throws(() => plan(id, { target: 31, mode: 'minutes' }), RangeError)
  }
})
test('single-sided breaths keep each nostril to its own direction', () => {
  const sides = (name) => {
    const id = practices.findIndex((p) => p.name === name)
    return new Set(plan(id).phases.map((s) => s.kind + s.nostril))
  }
  assert.deepEqual([...sides('Chandra Bhedī')], ['0left', '2right'])
  assert.deepEqual([...sides('Sūrya Bhedī')], ['0right', '2left'])
})
test('calm advice appears for holds, long rounds and very short ones', () => {
  assert.equal(advice([4, 0, 6, 0]), '')
  assert.equal(advice([8, 0, 12, 0]), '')
  for (const p of [[4, 0.5, 4, 0], [4, 0, 4, 1], [8, 0, 12.5, 0]]) assert.match(advice(p), /never strain/i)
  assert.match(advice([1, 0, 1.5, 0]), /light-headed/)
})
test('Step Down is always easier: nothing lengthens, holds only leave, and it reaches a resting point', () => {
  const steps = [
    [[4, 4, 8, 0], [4, 0, 4, 0]],
    [[4, 0, 8, 0], [3, 0, 6, 0]],
    [[6, 6, 6, 6], [4, 4, 4, 4]],
    [[4, 4, 4, 4], [4, 0, 4, 0]],
    [[4, 7, 8, 0], [4, 0, 4, 0]],
    [[5.5, 0, 5.5, 0], [4, 0, 4, 0]],
    [[4, 0, 4, 0], [3, 0, 3, 0]],
    [[3, 0, 3, 0], null],
    [[2, 0, 2, 0], null],
    [[1, 4, 8, 0], [1, 0, 3, 0]],
  ]
  for (const [from, to] of steps) assert.deepEqual(stepDown(from), to, from.join())
  for (let a = 1; a <= 12; a += 0.5)
    for (const h of [0, 0.5, 4, 12])
      for (let c = 1; c <= 16; c += 0.5)
        for (const d of [0, 3, 10]) {
          let now = [a, h, c, d], count = 0
          for (let next; (next = stepDown(now)); now = next) {
            assert.ok(next.every((n, i) => n <= now[i] && Number.isInteger(n * 2)), now + ' ' + next)
            assert.ok(next.some((n, i) => n < now[i]) && validRhythm({ id: -1, pattern: next, target: 1, mode: 'cycles' }))
            assert.ok(++count < 12)
          }
        }
})
test('stepping down mid-breath keeps the time practised, eases out, then finishes the remaining rounds', () => {
  const full = buildPlan({ id: -1, pattern: [4, 4, 8, 0], target: 4, mode: 'cycles' })
  const eased = stepPlan(full, 22)
  assert.deepEqual(eased.pattern, [4, 0, 4, 0])
  assert.deepEqual(eased.phases[position(eased, 21.9)].end, 22)
  const rest = eased.phases[position(eased, 22)]
  assert.deepEqual([rest.kind, rest.start, rest.end, fullness(rest, 22), fullness(rest, 26)], [4, 22, 26, 1, 0])
  assert.equal(eased.cycles, 4)
  assert.equal(eased.duration, 26 + 3 * 8)
  eased.phases.forEach((s, i) => assert.equal(s.start, i ? eased.phases[i - 1].end : 0))
  assert.equal(stepPlan(eased, 23), null)
  assert.equal(stepPlan(plan(0, { id: -1, pattern: [3, 0, 3, 0] }), 2), null)
  // Anulom Vilom still starts left and finishes both sides.
  const sides = stepPlan(plan(1, { target: 2 }), 17)
  assert.deepEqual(sides.phases.slice(-4).map((s) => s.nostril), ['left', 'right', 'right', 'left'])
  const timed = stepPlan(plan(5, { target: 2, mode: 'minutes' }), 30)
  assert.ok(timed.duration >= 120 && timed.duration < 128)
})
test('saved rhythms are bounded, and damaged storage never breaks the list', () => {
  const good = { key: 'a', name: 'Dusk', tag: 'Sleep', pinned: true, id: -1, pattern: [4, 2, 6, 0], target: 4, mode: 'cycles' }
  assert.deepEqual(readSaved([good]), [good])
  for (const bad of [null, 7, 'x', {}, { length: 3 }]) assert.deepEqual(readSaved(bad), [])
  const junk = [null, 1, [], { ...good, name: ' ' }, { ...good, name: 5 }, { ...good, pattern: [4, 0, 99, 0] }, { ...good, key: 3 }, { ...good, target: 1e9 }]
  assert.deepEqual(readSaved(junk), [])
  assert.deepEqual(readSaved([good, good]), [good])
  const [long] = readSaved([{ ...good, name: 'n'.repeat(90), tag: 'Cure', pinned: 'yes', extra: 1 }])
  assert.equal(long.name.length, 40)
  assert.deepEqual([long.tag, long.pinned, long.extra], ['Calm', false, undefined])
  assert.equal(readSaved(Array.from({ length: 80 }, (_, i) => ({ ...good, key: 'k' + i }))).length, 50)
  assert.deepEqual(tags, ['Calm', 'Focus', 'Energy', 'Sleep', 'Traditional'])
})
test('Hold-free mode turns any rhythm into its easy in and out, leaving the original alone', () => {
  const box = { id: 5, pattern: [4, 4, 4, 4], target: 60, mode: 'cycles' }
  const p = buildPlan(holdFree(box))
  assert.deepEqual([...new Set(p.phases.map((s) => s.kind))], [0, 2])
  assert.equal(p.duration, 480)
  assert.deepEqual(box.pattern, [4, 4, 4, 4])
  const sides = { id: 1, pattern: [4, 0, 4, 0], target: 5, mode: 'cycles' }
  assert.equal(holdFree(sides), sides)
})
test('stepping down inside a deeper round leaves the holds for the rest of the session', () => {
  const deep = { ...buildPlan({ id: -1, pattern: [3, 2, 6, 0], target: 4, mode: 'cycles' }), pattern: [3, 0, 6, 0] }
  deep.phases.forEach((s) => (s.pattern = [3, 2, 6, 0]))
  const eased = stepPlan(deep, 4)
  assert.deepEqual(eased.pattern, [3, 0, 3, 0])
  assert.ok(eased.phases.slice(3).every((s) => s.kind !== 1))
})
