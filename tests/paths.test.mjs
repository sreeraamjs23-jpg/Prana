import test from 'node:test'
import assert from 'node:assert/strict'
import { paths, open, FREE_DAYS } from '../app/paths.mts'
import { lesson, pathLesson, compilePractice, videoFor } from '../app/library.mts'
import { characters } from '../app/discovery.mts'
import { restoreProgress, recordDay, choosePath, repeatPath, earned, cycleOf, doneOn } from '../app/progress.mts'
const words = (s) => s.split(/\s+/).filter((w) => /[\p{L}\d]/u.test(w)).length
const anatomy = /\b(jaws?|teeth|tongue|ribs?|throat|lips?|forehead|shoulders?|muscles?|nose|nostrils?|airflow|posture|exhale|inhale)\b/i
const claims = /\b(cures?|treats?|heals?|healing|detox|therapy|insomnia|anxiety|proven|guarantee)\b/i
const date = (n) => new Date(Date.UTC(2026, 0, 1 + n)).toISOString().slice(0, 10)
const walk = (p, from, days) => {
  for (let i = 0; i < days; i++) p = recordDay(p, { day: date(from + i), id: 'r' + (from + i), source: 'lesson', seconds: 60 })
  return p
}
const start = () => restoreProgress({ version: 3, character: 'spark', paced: true })

test('three paths hold 21 days each, with plain short lines and shields of their own', () => {
  const names = paths.flatMap((p) => [...p.days.map((d) => d[4]), p.cup])
  assert.equal(new Set(names).size, 66)
  assert.equal(new Set(paths.flatMap((p) => p.days.map((d) => d[1]))).size, 63)
  assert.equal(new Set(paths.flatMap((p) => p.motifs)).size, 21)
  for (const p of paths) {
    assert.equal(p.days.length, 21, p.id)
    for (const text of [p.line, p.cupWords, ...p.days.flatMap((d) => [d[1], d[5]])]) {
      assert.ok(words(text) >= 4 && words(text) <= 10, `${p.id}: ${text}`)
      assert.doesNotMatch(text, anatomy)
      assert.doesNotMatch(text, claims)
    }
  }
})
test('no day of any path has a hold, whatever length is chosen', () => {
  for (const p of paths)
    for (let day = 1; day <= 21; day++) {
      const item = pathLesson(p.id, 'giant', day)
      for (const minutes of [1, 5, 12, 20]) {
        const built = compilePractice(item, { minutes, paced: true, deeper: true, extra: true })
        assert.equal(built.duration, minutes * 60)
        assert.ok(built.phases.every((s) => s.kind !== 1 && s.kind !== 3), `${p.id} ${day}`)
      }
    }
  assert.throws(() => pathLesson('constructor', 'giant', 1))
  assert.throws(() => pathLesson('sleep', 'giant', 22))
})
test('a technique is explained the first time a path uses it, and only then', () => {
  for (const p of paths) {
    const taught = p.days.map((_, i) => pathLesson(p.id, 'spark', i + 1)).filter((x) => x.teach)
    assert.equal(new Set(taught.map((x) => x.mode)).size, taught.length)
    assert.ok(taught.length)
    for (const item of taught) assert.ok(videoFor(item))
  }
})
test('changing path keeps the place on both, and finishing one is never lost', () => {
  let p = walk(start(), 0, 5)
  p = choosePath(p, 'sleep', date(5))
  assert.deepEqual([p.path, p.lessons.length, doneOn(p, 'first')], ['sleep', 0, 5])
  p = walk(p, 5, 21)
  assert.deepEqual([doneOn(p, 'sleep'), earned(p, 0), earned(p, 6, 'first'), earned(p, 5, 'first')], [21, 1, 0, 1])
  p = choosePath(p, 'first', date(26))
  assert.deepEqual([p.path, p.lessons.length, p.completed.length, p.completed[0].path, cycleOf(p)], ['first', 5, 1, 'sleep', 1])
  assert.deepEqual([earned(p, 0, 'sleep'), earned(p, 21, 'sleep'), earned(p, 0)], [1, 1, 0])
  p = choosePath(walk(p, 30, 16), 'sleep', date(50))
  assert.deepEqual([cycleOf(p), p.lessons.length, earned(p, 0, 'first'), earned(p, 1)], [2, 0, 1, 1])
  assert.deepEqual(restoreProgress(JSON.parse(JSON.stringify(p))), p)
})
test('the same path is not lost by choosing it again, and repeating still works', () => {
  const p = walk(start(), 0, 4)
  assert.equal(choosePath(p, 'first', date(9)), p)
  const again = repeatPath(walk(start(), 0, 21), date(22))
  assert.deepEqual([again.lessons.length, cycleOf(again), again.completed[0].path], [0, 2, 'first'])
})
test('older progress and hostile values open on the first path', () => {
  const days = Array.from({ length: 7 }, (_, i) => date(i))
  const old = restoreProgress({ version: 3, character: 'giant', lessons: days, active: days, advanced: days, completed: [{ cycle: 1, character: 'giant', on: date(0) }] })
  assert.deepEqual([old.path, old.lessons.length, old.completed[0].path, cycleOf(old)], ['first', 7, 'first', 2])
  const odd = restoreProgress({ version: 3, path: '__proto__', kept: { sleep: ['x', date(1)], constructor: [date(2)], focus: 7 }, lessons: [] })
  assert.deepEqual([odd.path, odd.kept], ['first', { sleep: [date(1)] }])
})
test('the first path and the first three days of every other are free', () => {
  assert.equal(FREE_DAYS, 3)
  for (let day = 1; day <= 21; day++) {
    assert.equal(open('first', day, false), true)
    assert.equal(open('sleep', day, false), day <= 3)
    assert.equal(open('sleep', day, true), true)
  }
  assert.ok(characters.every((c) => lesson(c.id, 21)))
})
