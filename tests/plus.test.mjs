process.env.TZ = 'Asia/Kolkata'
import test from 'node:test'
import assert from 'node:assert/strict'
import rhythm from '../app/src/main/assets/rhythm.js'
const { compileFlow, easeFlow, readFlows, made, taste, flowable, minutesOf, validSteps, FREE_MINUTES } = await import('../app/flow.mts')
const { goals, DAYS, WEEKS, LENGTHS, makeProgramme, readProgramme, nextSession, recordSession, total } = await import('../app/programme.mts')
const { patterns, say } = await import('../app/patterns.mts')
const { marks, salvage } = await import('../app/keep.mts')
const options = { paced: true, quiet: false, settle: null, closing: null, holdFree: false }
const joined = (plan) => plan.phases.every((p, i) => p.end > p.start && p.start === (i ? plan.phases[i - 1].end : 0)) && plan.phases.at(-1).end === plan.duration
const day = (n, hour = 9) => new Date(2026, 0, 1 + n, hour).getTime()

test('a flow counts every round of every technique, and an abandoned plan session knows it was one', () => {
  const plan = compileFlow(made[0].steps, options)
  const counted = new Set()
  let part = 0
  for (const p of plan.phases) { if (p.next) part++; if (p.cycle && p.kind !== 4) counted.add(part + '-' + p.cycle) }
  const { cycles } = marks(plan.phases)
  assert.equal(cycles.length, counted.size)
  assert.ok(cycles.every((at, i) => !i || at > cycles[i - 1]))
  const draft = (at) => JSON.stringify({ key: 'a-1', start: 1e12, late: 0, total: 100, planned: true, at, when: 1e12 + at * 1000, breaths: [], cycles: [10], record: { id: -1 } })
  assert.deepEqual([79, 80].map((at) => salvage(draft(at), '', 2e12).planned), [false, true])
})
test('a flow fills its minutes exactly, rests at each change and never holds the breath', () => {
  for (const { name, steps } of made) {
    for (const list of [steps, taste(steps)]) {
      const plan = compileFlow(list, options)
      assert.ok(joined(plan), name)
      assert.equal(plan.duration, minutesOf(list) * 60, name)
      assert.ok(plan.phases.every((p) => p.kind !== 1 && p.kind !== 3), name)
      assert.equal(plan.phases.filter((p) => p.next).length, list.length - 1, name)
      assert.equal(plan.phases.filter((p) => p.cue === 'Settle').length, 1, name)
    }
  }
  assert.ok(!flowable.some((t) => ['box', 'wind-down', 'triangle', 'one-one-two'].includes(t.id)))
  assert.equal(compileFlow(made[0].steps, { ...options, paced: false }).mode, 'natural')
  // Each technique counts its own rounds, so the voice guides every one from its start.
  const plan = compileFlow([{ practice: 'bhramari', minutes: 2 }, { practice: 'anulom-vilom', minutes: 2 }], options)
  const second = plan.phases.filter((p) => p.nostril)
  assert.deepEqual([second[0].cycle, second.at(-1).cycle === second[0].rounds], [1, true])
  assert.ok(plan.phases.filter((p) => p.hum).every((p) => p.end <= 120))
})
test('an easier rhythm in a flow changes only the technique being practised', () => {
  const plan = compileFlow([{ practice: 'bhramari', minutes: 3 }, { practice: 'anulom-vilom', minutes: 3 }, { practice: 'resonance', minutes: 3 }], options)
  const at = plan.phases.find((p) => p.start > 240 && p.kind === 2).start + 1
  const eased = easeFlow(plan, at, rhythm.stepPlan)
  assert.ok(joined(eased))
  assert.equal(eased.duration, plan.duration)
  assert.deepEqual(eased.phases.filter((p) => p.end <= 180), plan.phases.filter((p) => p.end <= 180))
  assert.deepEqual(eased.phases.filter((p) => p.start >= 360), plan.phases.filter((p) => p.start >= 360))
  const now = eased.phases.filter((p) => p.start > at + 4 && p.end < 350 && p.kind < 4)
  assert.ok(now.length && now.every((p) => p.nostril && !p.hum && p.end - p.start < 4))
  // A second step, and one in the next technique, both still work.
  assert.ok(joined(easeFlow(eased, 400, rhythm.stepPlan)))
})
test('saved flows are read back as if a stranger wrote them', () => {
  const good = { key: 'abc-1', name: '  After work ', steps: [{ practice: 'bhramari', minutes: 5, extra: 1 }] }
  assert.deepEqual(readFlows([good, good, null, { ...good, key: '<b>' }, { ...good, key: 'x', steps: [{ practice: 'box', minutes: 5 }] }, { ...good, key: 'y', steps: [] }]),
    [{ key: 'abc-1', name: 'After work', steps: [{ practice: 'bhramari', minutes: 5 }] }])
  for (const raw of [null, {}, 'x', 4]) assert.deepEqual(readFlows(raw), [])
  assert.equal(validSteps([{ practice: 'resonance', minutes: 30 }, { practice: 'resonance', minutes: 30 }, { practice: 'minute', minutes: 1 }]), false)
  assert.ok(FREE_MINUTES <= 30)
})

const walk = (p, feeling, history = []) => {
  const seen = []
  for (let n = 0, next; (next = nextSession(p, history)); n++) {
    const time = day(n)
    history.unshift({ id: -1, time, length: next.minutes * 60, practice: next.practice, feeling: feeling(next, n) })
    p = recordSession(p, time)
    seen.push(next)
  }
  return { p, seen }
}
test('every plan runs to its end, hold-free, inside its minutes and never in a hurry', () => {
  for (const goal of Object.keys(goals)) for (const days of DAYS) for (const weeks of WEEKS) for (const minutes of LENGTHS) {
    const { p, seen } = walk(makeProgramme({ goal, minutes, days, weeks }, [], false, new Date(day(0))), () => 'Calmer')
    assert.equal(seen.length, days * weeks)
    assert.equal(total(p), p.done.length)
    for (const s of seen) {
      assert.ok(s.minutes >= 2 && s.minutes <= minutes && flowable.some((t) => t.id === s.practice))
      assert.ok(!s.pace || !s.pace[1] && !s.pace[3] && s.pace[0] + s.pace[2] <= 13)
    }
    const main = seen.filter((s) => s.practice === goals[goal].main)
    assert.ok(main.every((s, i) => !i || s.pace[2] - main[i - 1].pace[2] <= 2))
  }
})
test('a plan listens: discomfort makes it easier, and a favourite returns', () => {
  const start = makeProgramme({ goal: 'rest', minutes: 20, days: 5, weeks: 4 }, [], false, new Date(day(0)))
  const easy = walk(start, () => undefined).seen
  const hard = walk(start, (s, n) => (n === 11 ? 'Uncomfortable' : undefined)).seen
  assert.deepEqual(hard.slice(0, 12), easy.slice(0, 12))
  assert.match(hard[12].why, /Shorter and easier/)
  assert.ok(hard[12].minutes < easy[12].minutes && hard[12].pace[2] < easy[10].pace[2])
  // The practice that felt wrong leaves the plan for good.
  assert.ok(!hard.slice(12).some((s) => s.practice === hard[11].practice && hard[11].practice !== 'long-exhale'))
  const loved = walk(start, (s) => (s.practice === 'bhramari' ? 'Calmer' : 'Same')).seen
  assert.equal(loved.at(-1).practice, 'bhramari')
  assert.match(loved.at(-1).why, /You chose Calmer after this one \d+ times/)
  let quiet = start
  for (let n = 0, s; (s = nextSession(quiet, [], true)); n++) {
    assert.notEqual(s.practice, 'bhramari')
    quiet = recordSession(quiet, day(n))
  }
})
test('a plan moves once a day, and a damaged one is set aside', () => {
  const p = makeProgramme({ goal: 'clear', minutes: 5, days: 3, weeks: 2 }, [], false, new Date(day(0)))
  const once = recordSession(p, day(0))
  assert.equal(recordSession(once, day(0, 20)), once)
  assert.equal(recordSession(once, day(9)).done.length, 2)
  assert.deepEqual(readProgramme(JSON.parse(JSON.stringify(once))), once)
  for (const raw of [null, 3, [], { ...p, goal: 'constructor' }, { ...p, minutes: 999 }, { ...p, version: 2 }, { ...p, made: '<b>' }]) assert.equal(readProgramme(raw), null)
  assert.equal(readProgramme({ ...p, done: [{ on: 'x' }, null, once.done[0], once.done[0]] }).done.length, 1)
})
test('patterns speak only after enough answers, and only in counts', () => {
  const now = new Date(day(40)), label = (r) => r.practice
  const sit = (n, hour, practice, feeling, length = 300) => ({ id: -1, time: day(n, hour), length, practice, feeling })
  const four = Array.from({ length: 4 }, (_, n) => sit(n, 21, 'Bhrāmarī', 'Calmer'))
  assert.deepEqual([patterns(four, now, label).findings, patterns(four, now, label).needed], [[], 1])
  const rows = [...four, sit(5, 21, 'Bhrāmarī', 'Same'), ...Array.from({ length: 6 }, (_, n) => sit(n + 10, 9, 'Resonance', n ? 'Same' : 'Calmer', 900)), sit(3, 9, 'Other', undefined), sit(99, 9, 'Resonance', 'Calmer')]
  const p = patterns(rows, now, label)
  assert.equal(say(p.findings[0]), 'After Bhrāmarī, you chose Calmer 4 of 5 times.')
  assert.equal(say(p.findings[1]), 'When you practised at night, you chose Calmer 4 of 5 times.')
  assert.equal(p.rated, 11)
  assert.equal(p.months.length, 12)
  assert.equal(p.months.reduce((n, m) => n + m.sessions, 0), 12)
})
