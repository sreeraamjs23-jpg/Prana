import test from 'node:test'
import assert from 'node:assert/strict'
import { characters } from '../app/discovery.mts'
import { lesson, quick, compilePractice, standalone } from '../app/library.mts'
test('126 distinct invitations, short and full versions, complete rounds, quiet and own pace', () => {
  const labels = new Set()
  for (const c of characters)
    for (let i = 1; i <= 21; i++) {
      const day = lesson(c.id, i)
      labels.add(day.prompt)
      for (const minutes of [1, 5, 12, 20])
        for (const paced of [false, true])
          for (const variation of [false, true]) {
            const p = compilePractice(day, { minutes, paced, quiet: true, variation, extra: true })
            assert.equal(p.duration, minutes * 60)
            assert.equal(p.phases.at(-1).end, p.duration)
            let time = 0
            for (const phase of p.phases) {
              assert.equal(phase.start, time)
              assert.ok(phase.end > time)
              assert.ok(!phase.hum)
              if (!paced) assert.equal(phase.kind, 4)
              if (phase.kind !== 4)
                assert.ok([0, 2].includes(phase.kind) && phase.end - time >= 3 && phase.end - time <= 6)
              time = phase.end
            }
            assert.equal(p.phases.at(-1).kind, 4)
            if (minutes === 5) {
              assert.equal(p.phases[0].end, p.mode === 'natural' ? 3 : 5)
            }
          }
    }
  assert.equal(labels.size, 126)
  assert.throws(() => lesson('bad', 1))
  assert.throws(() => lesson('giant', 22))
})
test('all quick practices have exact lengths, unique IDs and gentle alternatives', () => {
  assert.deepEqual(
    quick.map((x) => x.minutes),
    [2, 2, 2, 3, 4],
  )
  assert.equal(
    new Set([...quick, ...standalone].map((x) => x.id)).size,
    quick.length + standalone.length,
  )
  for (const item of [...quick, ...standalone]) {
    const p = compilePractice(item, { paced: false, quiet: true, variation: true, skipOpening: true })
    assert.equal(p.duration, item.minutes * 60)
    assert.ok(p.phases.every((x) => x.kind === 4 && !x.hum && !x.nostril))
  }
  assert.equal(compilePractice(quick[4], { paced: true }).silent, true)
  assert.equal(
    compilePractice(quick[2], { paced: true, variation: true }).phases.some((s) => s.hum),
    true,
  )
  assert.equal(
    compilePractice(quick[2], { paced: true }).phases.some((s) => s.hum),
    false,
  )
})
test('optional variation supplies both sides, rests, no cues after switching to natural', () => {
  const day = lesson('spark', 9)
  const p = compilePractice(day, { minutes: 12, variation: true, paced: true, extra: true })
  assert.deepEqual(
    p.phases
      .filter((s) => s.nostril)
      .slice(0, 4)
      .map((s) => s.nostril),
    ['left', 'right', 'right', 'left'],
  )
  assert.ok(p.phases.filter((s) => s.kind === 4).length >= 4)
  assert.ok(!compilePractice(day, { minutes: 5, paced: true }).phases.some((s) => s.nostril))
  assert.equal(compilePractice(day, { minutes: 5, paced: true, skipOpening: true }).phases[0].kind, 0)
})
test('studio classics and all Explore entries have brief settling and real turn boundaries', () => {
  for (const item of [...quick, ...standalone]) {
    const built = compilePractice(item, { paced:true })
    assert.equal(built.opening, item.mode === 'natural' ? 3 : 5)
    assert.equal(built.phases.at(-1).end, item.minutes * 60)
  }
  for (const [mode, seconds] of [['box',[4,4,4,4]],['windDown',[4,7,8]]]) {
    const item = standalone.find(x=>x.mode===mode)
    const built = compilePractice(item, { paced:true })
    assert.deepEqual(built.phases.slice(1,1+seconds.length).map(x=>[x.kind,x.end-x.start]),seconds.map((n,i)=>[i,n]))
    assert.ok(built.cycles<=4)
  }
})

test('guided sessions spend their time breathing, with short rests and only whole cycles', () => {
  const day = lesson('alchemist', 9)
  const sum = (steps) => steps.reduce((n, s) => n + s.end - s.start, 0)
  for (const [minutes, share, settle, close] of [[1, 0.8, 5, 5], [5, 0.85, 5, 10], [12, 0.9, 8, 10], [20, 0.9, 8, 10]])
    for (const variation of [false, true])
      for (const extra of [false, true]) {
        const p = compilePractice(day, { minutes, paced: true, variation, extra })
        const span = variation ? 16 : 8
        assert.equal(p.guided, sum(p.phases.filter((s) => s.kind !== 4)))
        assert.equal(p.guided % span, 0)
        assert.ok(p.guided / p.duration >= share, [minutes, variation, extra, p.guided].join())
        assert.equal(p.opening, settle)
        const rests = p.phases.filter((s) => s.cue === 'Rest').map((s) => s.end - s.start)
        const last = rests.pop()
        assert.ok(last >= close && last < close + span, 'closing ' + last)
        assert.equal(rests.length, p.sets - 1)
        assert.ok(rests.every((n) => n === 10))
      }
})
test('longer lessons always include a rest, and more short sets stay optional', () => {
  const day = lesson('alchemist', 1)
  const sets = (minutes, extra) => compilePractice(day, { minutes, paced: true, extra }).sets
  assert.deepEqual([1, 5, 12, 20].map((m) => sets(m, false)), [1, 1, 2, 3])
  assert.deepEqual([1, 5, 12, 20].map((m) => sets(m, true)), [1, 1, 3, 5])
})
test('hold practices never gain rounds from shorter settling', () => {
  for (const id of ['box', 'wind-down']) {
    const item = standalone.find((x) => x.id === id)
    for (const settle of [undefined, 0, 15]) assert.ok(compilePractice(item, { paced: true, settle, closing: 5 }).cycles <= 4)
  }
})
test('chosen settle and closing times are bounded and malformed values use the defaults', () => {
  const day = lesson('alchemist', 1)
  const p = (o) => compilePractice(day, { minutes: 5, paced: true, ...o })
  assert.equal(p({ settle: 0 }).phases[0].kind, 0)
  assert.equal(p({ settle: 15 }).opening, 15)
  assert.ok(p({ closing: 20 }).phases.at(-1).end - p({ closing: 20 }).phases.at(-1).start >= 20)
  for (const bad of [NaN, Infinity, -1, 16, 2.5, '9', null]) assert.equal(p({ settle: bad }).opening, 5)
  for (const bad of [NaN, 4, 21, '9', null]) assert.deepEqual(p({ closing: bad }), p({}))
  assert.equal(compilePractice(standalone[0], { settle: 15 }).opening, 3)
  assert.equal(compilePractice(standalone[0], { settle: 0 }).opening, 0)
})
