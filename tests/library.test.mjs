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
                assert.ok([0, 2].includes(phase.kind) && phase.end - time >= 3 && phase.end - time <= 7)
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
  const day = lesson('alchemist', 9)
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
  for (const [minutes, share, settle, close] of [[1, 0.75, 5, 5], [5, 0.85, 5, 10], [12, 0.9, 8, 10], [20, 0.9, 8, 10]])
    for (const variation of [false, true])
      for (const extra of [false, true]) {
        const p = compilePractice(day, { minutes, paced: true, variation, extra })
        const span = variation ? 16 : 9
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

test('every technique has a category, a plain first line and no medical promise', () => {
  const ids = standalone.map((x) => x.id)
  for (const id of ['deep-breath', 'chandra-bhedi', 'surya-bhedi', 'ujjayi', 'shitali', 'shitkari', 'nada', 'triangle', 'one-one-two'])
    assert.ok(ids.includes(id), id)
  assert.ok(!ids.some((id) => /kapal|bhast/.test(id)))
  for (const item of standalone.slice(1)) {
    assert.ok(item.tags.length && item.tags.every((t) => ['Calm', 'Focus', 'Energy', 'Sleep', 'Traditional'].includes(t)), item.id)
    assert.ok(item.prompt.split('.')[0].length <= 60, item.id)
    assert.doesNotMatch(item.prompt + (item.more || ''), /cure|treat|heal|blood pressure|detox/i)
  }
})
test('techniques offer exact paces, single sides and a rotating sound', () => {
  const find = (id) => standalone.find((x) => x.id === id)
  const p = (id, o) => compilePractice(find(id), { paced: true, ...o })
  assert.deepEqual(find('sama-vritti').paces, [[4, 0, 4, 0], [5, 0, 5, 0], [6, 0, 6, 0]])
  assert.deepEqual(p('sama-vritti', { pace: 2 }).pattern, [6, 0, 6, 0])
  assert.equal(p('sama-vritti', { pace: 2 }).rhythm, '6s in · 6s out')
  for (const pace of [-1, 9, NaN, '1', null]) assert.deepEqual(p('sama-vritti', { pace }), p('sama-vritti'))
  assert.deepEqual(p('box').pattern, [4, 4, 4, 4])
  for (const item of standalone.slice(1))
    for (const pace of (item.paces || [0]).keys()) {
      const plan = p(item.id, { pace, settle: 0, closing: 5 })
      assert.ok(plan.cycles && plan.duration === item.minutes * 60, item.id)
      if (plan.pattern[1] || plan.pattern[3]) assert.ok(plan.cycles <= 4, item.id)
    }
  const sides = (id) => [...new Set(p(id).phases.filter((s) => s.nostril).map((s) => s.kind + s.nostril))]
  assert.deepEqual(sides('chandra-bhedi'), ['0left', '2right'])
  assert.deepEqual(sides('surya-bhedi'), ['0right', '2left'])
  assert.deepEqual([...new Set(p('nada').phases.map((s) => s.sound).filter(Boolean))], ['A', 'U', 'M', 'Om'])
  assert.equal(p('nada', { quiet: true }).mode, 'natural')
})
test('the 21 daily lessons never contain a hold', () => {
  for (const id of ['spark', 'giant', 'alchemist', 'sentinel', 'architect', 'vessel'])
    for (let day = 1; day <= 21; day++)
      for (const variation of [false, true])
        assert.ok(compilePractice(lesson(id, day), { minutes: 5, paced: true, variation }).phases.every((s) => [0, 2, 4].includes(s.kind)))
})
test('techniques last as long as a person chooses, from 1 to 30 minutes', () => {
  const nose = standalone.find((x) => x.id === 'anulom-vilom')
  for (const minutes of [1, 7, 15, 30]) assert.equal(compilePractice(nose, { paced: true, minutes }).duration, minutes * 60)
  for (const minutes of [0, 31, 2.5, NaN, '9', null]) assert.equal(compilePractice(nose, { paced: true, minutes }).duration, 120)
  assert.deepEqual([11, 12, 19, 20, 30].map((minutes) => compilePractice(nose, { paced: true, minutes }).sets), [1, 2, 2, 3, 3])
  assert.equal(compilePractice(quick[0], { paced: true, minutes: 9 }).duration, 120)
})
test('each character has its own daily rhythm, and only a chosen deeper session holds, for four rounds at most', () => {
  for (const c of characters) {
    const day = lesson(c.id, 1)
    const usual = compilePractice(day, { minutes: 5, paced: true })
    assert.deepEqual(usual.pattern, [c.counts[0], 0, c.counts[1], 0])
    for (const minutes of [1, 5, 12, 20]) {
      const p = compilePractice(day, { minutes, paced: true, deeper: true })
      const held = new Set(p.phases.filter((s) => s.kind === 1 || s.kind === 3).map((s) => s.cycle))
      assert.ok(held.size >= 2 && held.size <= 4 && Math.max(...held) === held.size, c.id + minutes)
      assert.equal(p.phases.at(-1).end, minutes * 60)
      assert.equal(p.guided, p.phases.filter((s) => s.kind < 4).reduce((n, s) => n + s.end - s.start, 0))
      if (minutes > 1) assert.equal(p.phases.findLast((s) => s.kind === 2).end - p.phases.findLast((s) => s.kind === 2).start, c.counts[1])
      p.phases.forEach((s, i) => i && assert.equal(s.start, p.phases[i - 1].end))
    }
    for (const o of [{ holdFree: true }, { paced: false }, { variation: true }])
      assert.ok(compilePractice(lesson(c.id, 9), { minutes: 5, paced: true, deeper: true, ...o }).phases.every((s) => s.kind !== 1 && s.kind !== 3), c.id)
    assert.ok(compilePractice(lesson(c.id, 18), { minutes: 5, paced: true, deeper: true }).phases.every((s) => s.kind === 4))
  }
})
test('each cycle breathes a little longer, stays hold-free, offers the first rhythm and stops growing at the third', () => {
  for (const c of characters) {
    let before = [c.counts[0], c.counts[1]], hold = 0
    for (const cycle of [1, 2, 3, 4, 9]) {
      const day = lesson(c.id, 1, cycle)
      const usual = compilePractice(day, { minutes: 5, paced: true })
      const [a, h, b, d] = usual.pattern
      assert.deepEqual([h, d], [0, 0])
      assert.ok(a >= before[0] && b >= before[1] && a + b <= 14 && b >= a, c.id + cycle)
      if (cycle === 2 || cycle === 3) assert.ok(a + b > before[0] + before[1], c.id + cycle)
      if (cycle > 3) assert.deepEqual([a, b], before)
      before = [a, b]
      if (cycle === 1) assert.equal(day.paces.length, 1)
      else assert.deepEqual(compilePractice(day, { minutes: 5, paced: true, pace: 1 }).pattern, [c.counts[0], 0, c.counts[1], 0])
      const held = Math.max(day.deeper[1], day.deeper[3])
      assert.ok(held >= hold && held <= 7, c.id + cycle)
      hold = held
      const deep = compilePractice(day, { minutes: 5, paced: true, deeper: true })
      assert.ok(new Set(deep.phases.filter((s) => s.kind === 1).map((s) => s.cycle)).size <= 4)
      assert.equal(deep.phases.at(-1).end, 300)
    }
  }
})
test('Hold-free mode removes every hold from every technique', () => {
  for (const item of standalone)
    for (const pace of (item.paces || [0]).keys()) {
      const p = compilePractice(item, { paced: true, pace, holdFree: true })
      assert.ok(p.phases.every((s) => s.kind !== 1 && s.kind !== 3), item.id)
      assert.doesNotMatch(p.rhythm, /\d · \d+ · \d/)
      assert.equal(p.duration, item.minutes * 60)
    }
})
test('a matched start offers its own counts first and the full rhythm beside them', async () => {
  const { lesson } = await import('../app/library.mts')
  assert.deepEqual(lesson('spark', 1, 1, [2, 4]).paces, [[2, 0, 4, 0], [3, 0, 6, 0]])
  assert.deepEqual(lesson('spark', 8, 1, [2, 4]).paces, [[3, 0, 6, 0]])
  assert.deepEqual(lesson('spark', 1, 2, [2, 4]).paces, lesson('spark', 1, 2).paces)
})
test('the first path explains its new technique on the day its line offers it, once', () => {
  for (const c of ['spark', 'giant', 'alchemist', 'sentinel']) {
    assert.deepEqual(Array.from({ length: 21 }, (_, i) => i + 1).filter((day) => lesson(c, day).teach), [9])
    assert.equal(lesson(c, 9, 2).teach, undefined)
  }
  for (const c of ['architect', 'vessel']) assert.equal(lesson(c, 9).teach, undefined)
})
