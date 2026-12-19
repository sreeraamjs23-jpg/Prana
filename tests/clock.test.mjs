import test from 'node:test'
import assert from 'node:assert/strict'
import { SessionClock } from '../packages/core/clock.ts'

test('delayed frames sample elapsed milliseconds, including the fraction before pause', () => {
  const clock = new SessionClock(500)
  assert.equal(clock.sample(560), 60)
  assert.equal(clock.sample(5100), 4600)
  clock.pause(5230.5)
  assert.equal(clock.sample(90000), 4730.5)
  clock.pause(91000)
  clock.resume(100000)
  assert.equal(clock.sample(100250), 4980.5)
})

test('stale animation timestamps and duplicate resume cannot rewind or add time', () => {
  const clock = new SessionClock(200)
  assert.equal(clock.sample(180), 0)
  clock.pause(300)
  clock.resume(900)
  clock.resume(950)
  assert.equal(clock.sample(1000), 200)
  assert.equal(clock.sample(990), 200)
  assert.equal(clock.sample(1010), 210)
  assert.equal(clock.sample(NaN), 210)
})
