import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync, readdirSync } from 'node:fs'
import { prepare, wrap, unwrap, migrate, lost, steps, readAll, salvage, once, marks, reached, worthKeeping } from '../app/keep.mts'
import { restoreProgress, earned } from '../app/progress.mts'
import { KEYS } from '../app/vault.mts'

// What each released build really wrote after 24 days of practice. Add one file for every release, never edit one.
const versions = readdirSync('tests/saved').map((file) => [file, JSON.parse(readFileSync('tests/saved/' + file, 'utf8'))])
const box = (data, broken) => {
  const all = { ...data }
  let writes = 0
  return { all, getItem: (k) => all[k] ?? null, removeItem: (k) => void delete all[k], setItem: (k, v) => { if (broken && ++writes === broken) throw new Error('full'); all[k] = String(v) } }
}
const shelf = (slots = {}) => ({ slots, read: (s) => slots[s] ?? '', write: (s, text) => void (slots[s] = text) })
const NOW = Date.parse('2027-01-02T09:00:00Z')

test('every earlier version updates without losing a day, a session, a shield or a choice', () => {
  assert.ok(versions.length >= 4)
  for (const [name, saved] of versions) {
    const store = box(saved), kept = shelf(), before = restoreProgress(JSON.parse(saved.path))
    prepare(store, kept, 20, NOW)
    const after = JSON.parse(store.all.path)
    assert.equal(after.version, 3, name)
    assert.deepEqual(after, before, name)
    assert.equal(after.active.length, 24, name)
    for (const day of [1, 7, 21, 0]) assert.ok(earned(after, day, 'first') >= 1, name + ' shield ' + day)
    for (const key of ['sessions', 'preferences', 'rhythm', 'savedRhythms']) assert.equal(store.all[key], saved[key], name + ' ' + key)
    // The copy from before the update holds the stored text as it was.
    assert.deepEqual(unwrap(kept.slots.update).data, readAll(box(saved)), name)
    const once = JSON.stringify(store.all)
    prepare(store, kept, 20, NOW + 1)
    assert.equal(JSON.stringify(store.all), once, name + ' changes nothing the second time')
  }
})
test('a step that would lose something is refused, and so is one that fails', () => {
  const data = readAll(box(versions[0][1]))
  for (const bad of [
    (d) => ({ ...d, sessions: '[]' }),
    (d) => ({ ...d, path: '{"version":3}' }),
    (d) => { delete d.preferences; return d },
    (d) => ({ ...d, path: JSON.stringify({ ...JSON.parse(d.path), advanced: [], active: [], lessons: [] }) }),
    () => { throw new Error('bug') },
  ]) assert.deepEqual(migrate(data, 0, [...steps, bad]), { data, schema: 0 })
  assert.deepEqual(migrate(data, steps.length).data, data)
  assert.deepEqual(lost(data, data), [])
})
test('a full phone keeps exactly what it had, and the steps run again next time', () => {
  const saved = versions[0][1], store = box(saved, 1)
  prepare(store, null, 20, NOW)
  assert.equal(store.all.path, saved.path)
  prepare(store, null, 20, NOW)
  assert.equal(JSON.parse(store.all.path).version, 3)
})
test('unreadable progress comes back from a rescue copy, and the damaged text is set aside', () => {
  const saved = versions.at(-1)[1], good = readAll(box(saved))
  for (const [key, bad] of [['path', '{"version":3,"less'], ['sessions', '{"bad":true}'], ['sessions', 'null'], ['path', '[]']]) {
    const store = box({ ...saved, rev: '9', build: '20', [key]: bad })
    const kept = shelf({ latest: wrap({ ...good, [key]: bad }, 9, 20, NOW), day: wrap(good, 4, 20, NOW - 1000) })
    assert.equal(prepare(store, kept, 20, NOW).mended, true)
    assert.equal(store.all[key], good[key])
    assert.equal(store.all[key + '.damaged'], bad)
  }
  const alone = box({ sessions: 'oops' })
  assert.equal(prepare(alone, null, 20, NOW).mended, false)
  assert.equal(alone.all['sessions.damaged'], 'oops')
})
test('changes Android had not finished storing come back, and an older copy never wins', () => {
  const good = readAll(box(versions.at(-1)[1]))
  const older = { ...good, sessions: '[]' }
  const store = box({ ...older, rev: '5', build: '20' })
  assert.deepEqual([prepare(store, shelf({ latest: wrap(good, 6, 20, NOW) }), 20, NOW).mended, store.all.sessions, store.all.rev], [true, good.sessions, '6'])
  const ahead = box({ ...good, rev: '7', build: '20' })
  assert.deepEqual([prepare(ahead, shelf({ latest: wrap(older, 6, 20, NOW) }), 20, NOW).mended, ahead.all.sessions], [false, good.sessions])
  // The web view lost everything while the app's own folder survived.
  const empty = box({})
  prepare(empty, shelf({ latest: wrap(good, 6, 20, NOW) }), 20, NOW)
  assert.deepEqual(readAll(empty), good)
  // A value the person's own copy did not have is not filled in from the past.
  const replaced = box({ path: good.path, sessions: good.sessions, rev: '9', build: '20' })
  prepare(replaced, shelf({ latest: wrap(good, 8, 20, NOW) }), 20, NOW)
  assert.equal(replaced.all.savedRhythms, undefined)
})
test('after a reset nothing returns, and hostile rescue copies are refused', () => {
  const store = box({})
  assert.equal(prepare(store, shelf({ latest: '{}', day: '{}', update: '{}' }), 20, NOW).mended, false)
  assert.deepEqual(readAll(store), {})
  for (const bad of ['', 'null', '[]', '{"app":"pranatma","rescue":2,"data":{}}', '{"app":"pranatma","rescue":1}']) assert.equal(unwrap(bad), null)
  assert.deepEqual(unwrap('{"app":"pranatma","rescue":1,"rev":-4,"data":{"path":7,"evil":"1","__proto__":"x"}}'), { rev: 0, build: 0, saved: 0, data: {} })
})
test('a day-old copy is renewed once a day and survives a bad afternoon', () => {
  const good = readAll(box(versions.at(-1)[1]))
  const kept = shelf({ latest: wrap(good, 3, 20, NOW) }), store = box({ ...good, rev: '3', build: '20' })
  prepare(store, kept, 20, NOW)
  const first = kept.slots.day
  prepare(store, kept, 20, NOW + 3600e3)
  assert.equal(kept.slots.day, first)
  prepare(store, kept, 20, NOW + 864e5)
  assert.notEqual(kept.slots.day, first)
})
test('a path from a version this one does not know keeps its days', () => {
  const path = JSON.parse(versions.at(-1)[1].path)
  assert.deepEqual(restoreProgress({ ...path, version: 9 }), restoreProgress(path))
})

const draft = (extra = {}) => ({
  key: 'abc-1', start: NOW - 300e3, late: 0, total: 300, lesson: true, at: 20, when: NOW - 280e3,
  breaths: [14, 24, 34, 44, 54, 64], cycles: [20, 30, 40, 50, 60, 70], record: { id: -1, day: 4, character: 'giant', source: 'My Path' }, ...extra,
})
test('an abandoned practice becomes one interrupted record with its real time, breaths and cycles', () => {
  const r = salvage(JSON.stringify(draft()), '65000 ' + (NOW - 200e3), NOW)
  assert.deepEqual(r.record, { id: -1, day: 4, character: 'giant', source: 'My Path', key: 'abc-1', time: NOW - 200e3, length: 65, ended: 'interrupted', breaths: 6, cycles: 5 })
  assert.equal(r.lesson, false)
  assert.equal(salvage(JSON.stringify(draft()), '245000 ' + NOW, NOW).lesson, true)
  assert.equal(salvage(JSON.stringify(draft({ lesson: false })), '245000 ' + NOW, NOW).lesson, false)
  const full = salvage(JSON.stringify(draft()), '900000 ' + NOW, NOW)
  assert.deepEqual([full.record.length, full.record.ended], [300, 'completed'])
  // Joined late: only the time breathed on this phone counts.
  assert.equal(salvage(JSON.stringify(draft({ late: 30 })), '65000 ' + NOW, NOW).record.length, 35)
  assert.equal(salvage(JSON.stringify(draft({ total: 0, breaths: [], cycles: [], at: 0 })), '9e9 ' + NOW, NOW).record.length, 7200)
})
test('a glance, a damaged note and a wrong clock add nothing false', () => {
  for (const [text, clock] of [['', ''], ['{"key"', ''], ['[]', ''], [JSON.stringify(draft({ at: 0.4 })), ''], [JSON.stringify(draft({ at: 9 })), 'x y'], [JSON.stringify(draft({ key: '<b>' })), '65000 1'], [JSON.stringify(draft({ start: NOW * 3 })), '65000 1']])
    assert.equal(salvage(text, clock, NOW), null)
  assert.equal(salvage(JSON.stringify(draft()), '65000 ' + NOW * 2, NOW).when, NOW)
  assert.deepEqual([worthKeeping(8, 1), worthKeeping(8, 0), worthKeeping(15, 0)], [true, false, true])
})
test('cycles count only when whole, and a repeated record is dropped once', () => {
  const phases = [{ kind: 4, start: 0, end: 5 }, { kind: 0, start: 5, end: 9, cycle: 1 }, { kind: 2, start: 9, end: 15, cycle: 1 }, { kind: 0, start: 15, end: 19, cycle: 2 }, { kind: 2, start: 19, end: 25, cycle: 2 }]
  assert.deepEqual(marks(phases), { breaths: [9, 19], cycles: [15, 25] })
  assert.deepEqual(marks(phases, 10), { breaths: [19], cycles: [25] })
  assert.equal(reached([15, 25], 24.9), 1)
  const a = { id: 0, time: 1, length: 60 }, b = { ...a, key: 'k' }
  assert.deepEqual(once([b, { ...b, feeling: 'Same' }, a, { ...a }, { ...a, time: 2 }]), [b, a, { ...a, time: 2 }])
})
test('the places progress lives in never change their names', () => {
  // Renaming any of these would open the next update on an empty app.
  for (const key of ['preferences', 'rhythm', 'sessions', 'path', 'hasSelectedCharacter', 'savedRhythms', 'letterRead']) assert.ok(KEYS.includes(key), key)
  const java = (name) => readFileSync('app/src/main/java/com/pranatma/app/' + name + '.java', 'utf8')
  assert.match(readFileSync('app/build.gradle', 'utf8'), /applicationId = 'com\.pranatma\.app'/)
  assert.match(java('MainActivity'), /loadUrl\("file:\/\/\/android_asset\/index\.html/)
  assert.match(java('MainActivity'), /setDomStorageEnabled\(true\)/)
  assert.doesNotMatch(java('MainActivity'), /setDataDirectorySuffix|deleteAllData|clearCache|destructive/)
  assert.match(java('MainActivity') + java('Shop'), /getSharedPreferences\("shop"/)
  assert.match(java('Kept'), /FOLDER = "backup", NAME = "progress\.json"/)
})
