import test from 'node:test'
import assert from 'node:assert/strict'
import { KEYS, LIMIT, isLocked, lock, pack, unlock, unpack } from '../app/vault.mts'

const kept = {
  path: JSON.stringify({ version: 3, character: 'spark', lessons: ['2026-01-01', '2026-01-02'], active: ['2026-01-01', '2026-01-02'], advanced: ['2026-01-01', '2026-01-02'] }),
  sessions: JSON.stringify([{ id: 0, time: 1, length: 60, note: 'मेरा मन शांत है 🌙' }]),
  introduced: 'true',
  stranger: '"no"',
}
const store = (values) => (key) => values[key] ?? null

test('a copy carries every known key, counts what is inside, and leaves the rest behind', () => {
  const copy = unpack(pack(store(kept), 1767225600000))
  assert.deepEqual(Object.keys(copy.data).sort(), ['path', 'sessions'])
  assert.equal(copy.data.sessions, kept.sessions)
  assert.deepEqual([copy.sessions, copy.saved], [1, 1767225600000])
  assert.ok(!KEYS.includes('introduced'))
})
test('empty, damaged, newer and oversized copies are refused', () => {
  const file = (change) => JSON.stringify({ app: 'pranatma', format: 1, saved: 1, data: { path: kept.path }, ...change })
  assert.ok(unpack(file({})))
  for (const bad of ['{}', '', null, 'null', '[]', '{"app":"pranatma"', pack(store({}), 1), file({ app: 'other' }), file({ format: 2 }), file({ data: null }),
    file({ data: { path: 'not json' } }), file({ data: { path: '{"character":"__proto__"}' } }), file({ data: { path: { character: 'spark' } } }), ' '.repeat(LIMIT) + file({})])
    assert.equal(unpack(bad), null, String(bad).slice(0, 60))
  assert.equal(unpack(file({ saved: 'soon' })).saved, 0)
  assert.equal(unpack('{"app":"pranatma","format":1,"data":{"path":' + JSON.stringify(kept.path) + ',"__proto__":"{}"}}').data.__proto__, Object.prototype)
})
test('only the right password opens a locked copy, and any change to the file is noticed', async () => {
  const text = pack(store(kept), 5)
  const file = await lock(text, 'soft morning é')
  assert.ok(isLocked(file))
  assert.doesNotMatch(file, /spark|sessions|शांत/)
  assert.notEqual(file, await lock(text, 'soft morning é'))
  assert.deepEqual(await unlock(file, 'soft morning e\u0301'), unpack(text))
  assert.equal(await unlock(file, 'soft morning'), null)
  const parts = JSON.parse(file)
  const flipped = (parts.data[0] === 'A' ? 'B' : 'A') + parts.data.slice(1)
  assert.equal(await unlock(JSON.stringify({ ...parts, data: flipped }), 'soft morning é'), null)
  for (const bad of [text, '{}', JSON.stringify({ ...parts, salt: 'AA==' }), JSON.stringify({ ...parts, locked: 2 }), JSON.stringify({ ...parts, data: 7 }), JSON.stringify({ ...parts, iv: '!' })])
    assert.equal(isLocked(bad), false)
})
