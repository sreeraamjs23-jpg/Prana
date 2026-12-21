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
              assert.equal(p.phases[0].end, 30)
              assert.ok(
                p.phases.filter((s) => s.kind !== 4).reduce((n, s) => n + s.end - s.start, 0) <= 180,
              )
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
test('studio classics and all Explore entries have five-second settling and real turn boundaries', () => {
  for (const item of [...quick, ...standalone]) {
    const built = compilePractice(item, { paced:true })
    assert.equal(built.opening, 5)
    assert.equal(built.phases.at(-1).end, item.minutes * 60)
  }
  for (const [mode, seconds] of [['box',[4,4,4,4]],['windDown',[4,7,8]]]) {
    const item = standalone.find(x=>x.mode===mode)
    const built = compilePractice(item, { paced:true })
    assert.deepEqual(built.phases.slice(1,1+seconds.length).map(x=>[x.kind,x.end-x.start]),seconds.map((n,i)=>[i,n]))
    assert.ok(built.rounds<=4)
  }
})
