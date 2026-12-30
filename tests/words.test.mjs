import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync, existsSync } from 'node:fs'
import { characters } from '../app/discovery.mts'
import { lesson, quick, standalone } from '../app/library.mts'
const read = (p) => readFileSync(new URL('../' + p, import.meta.url), 'utf8')
const words = (s) => s.split(/\s+/).filter((w) => /[\p{L}\d]/u.test(w)).length
const lines = (id) => Array.from({ length: 21 }, (_, i) => lesson(id, i + 1).prompt)
// Hands on a technique may name a nostril or lips. A daily thought never needs to.
const anatomy = /\b(jaws?|teeth|tongue|ribs?|collarbones?|throat|lips?|forehead|shoulders?|muscles?|nose|nostrils?|airflow|posture|exhale|inhale)\b/i
const claims = /\b(cures?|treats?|heals?|healing|detox|therapy|blood pressure|anxiety|proven)\b/i

test('every daily line is short, felt and free of anatomy or claims', () => {
  for (const c of characters) {
    for (const text of [...lines(c.id), c.line]) {
      assert.ok(words(text) >= 4 && words(text) <= 10, `${c.id}: ${text}`)
      assert.doesNotMatch(text, anatomy)
      assert.doesNotMatch(text, claims)
    }
    for (const text of c.weeks) assert.doesNotMatch(text, anatomy)
    for (let day = 1; day <= 21; day++) assert.doesNotMatch(lesson(c.id, day).title, anatomy)
  }
  for (const item of quick) assert.doesNotMatch(item.prompt, anatomy)
})

test('six voices stay apart: Agni is the briefest and Śānti the slowest', () => {
  const pace = Object.fromEntries(characters.map((c) => [c.id, lines(c.id).reduce((n, s) => n + words(s), 0) / 21]))
  for (const c of characters) {
    if (c.id !== 'spark') assert.ok(pace.spark < pace[c.id] - 1, c.id)
    if (c.id !== 'sentinel') assert.ok(pace.sentinel > pace[c.id] + 1, c.id)
  }
  assert.ok(lines('spark').every((s) => words(s) <= 6))
  assert.ok(lines('sentinel').every((s) => words(s) >= 9))
})

test('a technique opens with a feeling and keeps its safety words', () => {
  for (const item of standalone) {
    const first = item.prompt.split('.')[0]
    assert.ok(words(first) >= 2 && words(first) <= 12, item.id)
    assert.doesNotMatch(first, anatomy, item.id)
    assert.doesNotMatch(item.prompt + (item.more || ''), claims)
  }
  const has = { 'anulom-vilom': /Skip if blocked/, bhramari: /running out of air[\s\S]*nose or ear infection/, box: /Skip them if uncomfortable/,
    'wind-down': /Never strain/, 'chandra-bhedi': /Skip if your nose is blocked/, 'surya-bhedi': /Skip if your nose is blocked/, ujjayi: /Let go if your throat tightens/,
    shitali: /Skip it in cold or dusty air/, shitkari: /cold air or with sensitive teeth/, nada: /Stop before you run out of air/, triangle: /Skip the hold if it feels uncomfortable/, 'one-one-two': /Never force the hold/ }
  for (const [id, words] of Object.entries(has)) assert.match(standalone.find((item) => item.id === id).prompt, words, id)
})

test('shields, reminders and weekly thoughts follow the same rules', () => {
  const shields = [...read('app/src/main/assets/shelf.js').split('const cup')[0].matchAll(/\['([^']+)', '([^']+)'\]/g)]
  assert.equal(shields.length, 21)
  const java = read('app/src/main/java/com/pranatma/app/Reminders.java')
  const week = read('app/src/main/assets/path.js').match(/const intentions = \[([\s\S]*?)\]/)[1]
  const all = [...shields.map((m) => m[2]), ...[...week.matchAll(/'([^']+)'/g)].map((m) => m[1]),
    ...['Begin softly, before the day gets loud.', 'Leave one slow breath between two tasks.', 'Give the day four minutes to fade.']]
  for (const text of all) {
    assert.ok(words(text) >= 4 && words(text) <= 10, text)
    assert.doesNotMatch(text, anatomy)
  }
  for (const text of all.slice(-3)) {
    assert.ok(java.includes(text), text)
    assert.ok(read('app/src/main/assets/app.js').includes(text), text)
  }
})

test('the voice script is ready to record and stays out of the app', () => {
  assert.ok(!existsSync(new URL('../app/src/main/assets/VOICE_SCRIPT.md', import.meta.url)))
  const script = read('docs/VOICE_SCRIPT.md')
  const rows = [...script.matchAll(/^\| `(voice\/[a-z_\d]+\.opus)` \| ([^|]+) \| ([^|]+) \|$/gm)].map((m) => [m[1], m[2], m[3]])
  assert.ok(rows.length >= 45 && rows.length <= 55, String(rows.length))
  assert.equal(rows.length, 50)
  assert.match(script, /^Fifty short lines/m)
  assert.equal(new Set(rows.map((r) => r[0])).size, rows.length)
  assert.equal(new Set(rows.map((r) => r[1])).size, rows.length)
  for (const id of ['inhale_1', 'hold_in_1', 'exhale_1', 'hold_out_1', 'left_in', 'right_out', 'settle_1', 'palm_close'])
    assert.ok(rows.some((r) => r[0] === `voice/${id}.opus`), id)
  for (const [file, text] of rows) {
    const cue = /\/(inhale|hold|exhale|left|right|hum|sound)_/.test(file)
    assert.ok(words(text) >= (cue ? 3 : 4) && words(text) <= (cue ? 5 : 10), text)
    assert.doesNotMatch(text, anatomy)
    assert.doesNotMatch(text, claims)
  }
  assert.equal(rows.filter((r) => /\/(calm|yogic|self)_/.test(r[0])).length, 12)
  for (const word of ['Pūraka', 'Kumbhaka', 'Rechaka', 'Śāntiḥ', 'Bhrāmarī', 'Anulom Vilom']) assert.match(script, new RegExp(`^\\| ${word} \\|`, 'm'))
  // The voice and the screen say the same first words.
  for (const c of characters) assert.equal(rows.find((r) => r[0] === `voice/open_${c.id}.opus`)[1], lesson(c.id, 1).prompt)
})
