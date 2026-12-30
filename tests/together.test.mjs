import test from 'node:test'
import assert from 'node:assert/strict'
import { SHARED, invite, late, open, tidy } from '../app/together.mts'
import { compilePractice, standalone } from '../app/library.mts'

const now = Date.UTC(2026, 11, 30, 13, 7, 21)
const start = Date.UTC(2026, 11, 30, 13, 15)

test('every invite opens as the same practice, length and minute, however it is typed', () => {
  for (const practice of SHARED)
    for (const minutes of [1, 2, 5, 15, 30])
      for (const ahead of [0, 1, 37, 1430]) {
        const plans = { practice, minutes, start: start + ahead * 60000 }
        const code = invite(plans)
        assert.match(code, /^[0-9A-HJKMNP-TV-Z]{6}$/)
        for (const typed of [code, code.toLowerCase(), code.slice(0, 3) + ' ' + code.slice(3), code.replace(/0/g, 'o').replace(/1/g, 'l')])
          assert.deepEqual(open(typed, now), plans)
      }
  assert.equal(tidy(' k7-mI o'), 'K7M10')
})
test('a slip of the finger almost never opens another practice, and old or bad codes are refused', () => {
  const code = invite({ practice: 'resonance', minutes: 5, start })
  let wrong = 0, tried = 0
  for (let i = 0; i < 6; i++)
    for (const letter of '0123456789ABCDEFGHJKMNPQRSTVWXYZ') {
      if (letter === code[i]) continue
      tried++
      if (open(code.slice(0, i) + letter + code.slice(i + 1), now)) wrong++
    }
  assert.ok(wrong / tried < 0.02, `${wrong} of ${tried}`)
  for (const bad of ['', 'ABC', '<img>', '!!!!!!', '000000', 'ZZZZZZ']) assert.equal(open(bad, now), null)
  assert.equal(open(code, now - 25 * 3600000), null)
  assert.equal(open(code, now + 13 * 3600000), null)
  for (const bad of [{ practice: 'box' }, { minutes: 0 }, { minutes: 31 }, { start: start + 1 }, { start: NaN }])
    assert.throws(() => invite({ practice: 'resonance', minutes: 5, start, ...bad }))
})
test('two phones agree on every breath, nothing shared has a hold, and joining closes at half time', () => {
  for (const id of SHARED) {
    const item = standalone.find((x) => x.id === id)
    const plan = compilePractice(item, { minutes: 5, pace: 0, paced: true, settle: 5, closing: 10 })
    assert.equal(plan.duration, 300)
    assert.ok(plan.phases.every((p) => p.kind !== 1 && p.kind !== 3))
    for (const quiet of [true, false]) assert.equal(compilePractice(item, { minutes: 5, pace: 0, paced: false, quiet, settle: 5, closing: 10 }).duration, 300)
  }
  const plans = { practice: 'resonance', minutes: 5, start }
  assert.deepEqual([late(plans, start - 5000), late(plans, start + 61000), late(plans, start + 149999), late(plans, start + 150000)], [0, 61, 149.999, null])
})
