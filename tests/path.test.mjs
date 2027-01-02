import test from 'node:test'
import assert from 'node:assert/strict'
import { restoreProgress, recordDay, repeatPath, localDay, stage, cycleOf, earned, restDays } from '../app/progress.mts'
const v1 = {
  version: 1,
  character: 'spark',
  anchor: 'evening',
  quiet: true,
  minutes: 12,
  paced: true,
  spark: '2026-02-18',
}
const event = (i, source = 'lesson', seconds = 60) => ({
  id: 'visit-' + i,
  day: localDay(new Date(2026, 1, 18 + i)),
  source,
  seconds,
})
test('v1 migration keeps preferences and the first trial exactly once', () => {
  const p = restoreProgress(v1)
  assert.equal(p.version, 3)
  for (const key of ['character', 'anchor', 'quiet', 'minutes', 'paced', 'spark'])
    assert.equal(p[key], v1[key])
  assert.deepEqual(p.lessons, [v1.spark])
  assert.deepEqual(p.active, p.lessons)
  assert.deepEqual(restoreProgress(p), p)
  assert.deepEqual(restoreProgress({ ...p, character: 'giant' }).lessons, p.lessons)
  assert.equal(restoreProgress({ ...v1, spark: '2025-02-29' }).lessons.length, 0)
  assert.deepEqual(
    restoreProgress({ ...p, lessons: ['bad', '2026-02-18', '2026-02-18'] }).lessons,
    p.lessons,
  )
})
test('local day, one advance per day, duplicate IDs and continuity independent from lessons', () => {
  assert.equal(localDay(new Date(2026, 4, 9, 23, 59)), '2026-05-09')
  // Three breaths light the Spark. Day 1 is still ahead, and it is the real first lesson.
  let p = recordDay(restoreProgress(null), event(0, 'trial', 18))
  assert.deepEqual([p.lessons, p.active], [[], [v1.spark]])
  p = recordDay(p, { ...event(0), id: 'first-day' })
  assert.deepEqual(p.lessons, [v1.spark])
  for (const e of [event(1, 'trial', 24), event(2, 'general', 59), event(3, 'general', 60)])
    p = recordDay(p, e)
  assert.equal(p.lessons.length, 1)
  assert.deepEqual(p.active, [v1.spark, event(3).day])
  p = recordDay(p, { ...event(4), day: v1.spark })
  assert.equal(p.lessons.length, 1)
  p = recordDay(p, event(6))
  assert.equal(p.lessons.length, 2)
  assert.deepEqual(recordDay(p, { ...event(6), day: event(7).day }), p)
})
test('three stages and a completed constellation, repeat preserves continuity', () => {
  let p = restoreProgress(v1)
  for (let i = 1; i <= 22; i++) {
    assert.equal(
      stage(p.lessons.length),
      i >= 21 ? 'Constellation' : i >= 15 ? 'Radiant' : i >= 8 ? 'Flame' : 'Spark',
    )
    p = recordDay(p, event(i))
  }
  assert.equal(p.lessons.length, 21)
  const next = repeatPath(p, event(22).day)
  assert.deepEqual(next.lessons, [])
  assert.deepEqual(next.active, p.active)
  // A new round may begin on the day the last one closed, but only one lesson a day counts.
  const begun = recordDay(next, { ...event(27), day: event(20).day })
  assert.equal(begun.lessons.length, 1)
  assert.equal(recordDay(begun, { ...event(29), day: event(20).day }).lessons.length, 1)
  assert.equal(recordDay(next, event(28)).lessons.length, 1)
})
const finished = (p, from) => {
  for (let i = from; p.lessons.length < 21; i++) p = recordDay(p, event(i))
  return p
}
test('v2 records become v3 without losing lessons, shields or earlier repeats', () => {
  const days = Array.from({ length: 26 }, (_, i) => event(i).day)
  const v2 = { ...v1, version: 2, lessons: days.slice(21), active: days, advanced: days, receipts: ['a'] }
  const p = restoreProgress(v2)
  assert.deepEqual([p.lessons, p.advanced, p.receipts], [v2.lessons, days, ['a']])
  assert.deepEqual(p.completed, [{ cycle: 1, character: null, on: days[20], path: 'first' }])
  assert.equal(cycleOf(p), 2)
  assert.deepEqual(restoreProgress(p), p)
  assert.deepEqual(restoreProgress(JSON.parse(JSON.stringify(p))), p)
  assert.equal(cycleOf(restoreProgress(v1)), 1)
  // Three finished cycles waiting on a decision count two repeats.
  const long = Array.from({ length: 63 }, (_, i) => event(i).day)
  assert.equal(cycleOf(restoreProgress({ ...v2, lessons: long.slice(42), advanced: long, active: long })), 3)
})
test('each finished cycle is kept once, and every shield remembers how often it was earned', () => {
  let p = finished(restoreProgress(v1), 1)
  assert.equal(cycleOf(p), 1)
  assert.deepEqual([earned(p, 1), earned(p, 0)], [1, 1])
  assert.deepEqual(repeatPath(recordDay(restoreProgress(v1), event(1)), event(2).day).completed, [])
  p = repeatPath(p, event(22).day)
  assert.deepEqual(p.completed, [{ cycle: 1, character: 'spark', on: event(22).day, path: 'first' }])
  assert.equal(repeatPath(p, event(23).day), p)
  p = recordDay({ ...p, character: 'giant' }, event(24))
  assert.deepEqual([earned(p, 1), earned(p, 2), earned(p, 0), cycleOf(p)], [2, 1, 1, 2])
  p = repeatPath(finished(p, 25), event(60).day)
  assert.deepEqual(p.completed.map((c) => [c.cycle, c.character]), [[1, 'spark'], [2, 'giant']])
  const damaged = restoreProgress({ ...p, completed: ['x', null, { cycle: 9, character: '<b>', on: 'bad' }, p.completed[1]] })
  assert.deepEqual(damaged.completed, [{ cycle: 1, character: 'giant', on: event(60).day, path: 'first' }])
})
test('a gap or a chosen rest never costs a lesson, and the next lesson ends the rest', () => {
  let p = recordDay(restoreProgress(v1), event(1))
  p = recordDay(p, event(90))
  assert.equal(p.lessons.length, 3)
  p = restoreProgress({ ...p, rest: event(100).day })
  assert.equal(restDays(p, event(91).day), 9)
  assert.equal(restDays(p, event(100).day), 0)
  // A clock change or a damaged date can never trap someone in a long rest.
  assert.equal(restDays(p, event(10).day), 0)
  assert.equal(recordDay(p, event(92, 'general')).rest, event(100).day)
  const back = recordDay(p, event(93))
  assert.deepEqual([back.rest, back.lessons.length], [null, 4])
  assert.equal(restoreProgress({ ...p, rest: '2026-02-30' }).rest, null)
})
