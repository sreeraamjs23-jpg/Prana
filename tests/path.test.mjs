import test from 'node:test'
import assert from 'node:assert/strict'
import { restoreProgress, recordDay, repeatPath, localDay, stage } from '../app/progress.mts'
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
  assert.equal(p.version, 2)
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
  let p = recordDay(restoreProgress(null), event(0, 'trial', 18))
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
  const next = repeatPath(p)
  assert.deepEqual(next.lessons, [])
  assert.deepEqual(next.active, p.active)
  assert.equal(recordDay(next, { ...event(27), day: event(20).day }).lessons.length, 0)
  assert.equal(recordDay(next, event(28)).lessons.length, 1)
})
