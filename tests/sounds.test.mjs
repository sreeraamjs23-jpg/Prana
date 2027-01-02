import test from 'node:test'
import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { existsSync, mkdtempSync, readFileSync, readdirSync, rmSync, statSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import { AIR_SPAN, LOOP, LOOP_RATE, airOf, airflow, beds, breaths, credits, depthOf, drawing, ends, fitting, line, opening, opusSeconds, pitches, recipe, thought, thoughts, tonic, traditions } from '../app/sounds.mts'
import { characters } from '../app/discovery.mts'
const read = (p) => readFileSync(new URL('../' + p, import.meta.url), 'utf8')
const draw = (text) => { const work = drawing(text); let step; do step = work.next(); while (!step.done); return step.value }
const rms = (x, from = 0, to = x.length) => Math.sqrt(x.subarray(from, to).reduce((n, v) => n + v * v, 0) / (to - from))

test('every character has its own note, and cues always agree with the drone', () => {
  const notes = characters.map((c) => tonic(c.id))
  assert.equal(new Set(notes).size, 6)
  assert.equal(tonic(null), 136.1)
  for (const sa of notes) assert.deepEqual(pitches(sa).map((hz) => +(hz / sa).toFixed(6)), [3, 4, 2, 1.5])
})
test('each background closes its loop without a click, stays bounded and keeps both ears', () => {
  for (const id of Object.keys(beds)) {
    const [left, right] = draw(recipe(id, tonic('sentinel')))
    assert.equal(left.length, LOOP * LOOP_RATE)
    let peak = 0, jump = 0
    for (let i = 1; i < left.length; i++) {
      peak = Math.max(peak, Math.abs(left[i]), Math.abs(right[i]))
      jump = Math.max(jump, Math.abs(left[i] - left[i - 1]))
    }
    assert.ok(peak > 0.1 && peak <= 0.5001, id + ' ' + peak)
    assert.ok(Math.abs(left[0] - left[left.length - 1]) <= jump * 1.25, id + ' clicks')
    assert.ok(rms(left) > 0.018 && rms(right) > 0.018, id + ' is too quiet ' + rms(left))
    const balance = rms(left) / rms(right)
    assert.ok(balance > 0.6 && balance < 1.6, id + ' leans ' + balance)
  }
  assert.equal(recipe('constructor', 110), null)
})
test('the background opens on the way in, and sinks in a hold and on the way out', () => {
  assert.equal(opening(0, 0.6), 1)
  assert.ok(opening(2, 0.6) < 0.5 && opening(3, 0.6) === opening(2, 0.6) && opening(1, 0.6) === opening(2, 0.6))
  assert.ok(opening(4, 0.6) > opening(2, 0.6) && opening(4, 0.6) < 1)
  assert.equal(depthOf([]), 0)
  assert.equal(depthOf(['rain', 'tanpura']), beds.tanpura.depth)
})
test('the voice speaks for two rounds and then steps back', () => {
  const fade = { voice: 'fade', tradition: 'calm' }
  assert.equal(line({ kind: 0, cycle: 1 }, fade), 'voice/inhale_1.opus')
  assert.equal(line({ kind: 2, cycle: 2 }, fade), 'voice/exhale_2.opus')
  assert.equal(line({ kind: 0, cycle: 3 }, fade), null)
  assert.equal(line({ kind: 0, cycle: 6 }, { ...fade, voice: 'every' }), 'voice/inhale_2.opus')
  assert.equal(line({ kind: 0, cycle: 1 }, { ...fade, voice: 'edges' }), null)
  assert.equal(line({ kind: 4, cue: 'Rest' }, { ...fade, voice: 'edges' }, 300), 'voice/palm_close.opus')
  assert.equal(line({ kind: 4, cue: 'Rest' }, fade, 60), 'voice/close_2.opus')
  assert.equal(line({ kind: 0, cycle: 1, nostril: 'left' }, fade), 'voice/left_in.opus')
  assert.equal(line({ kind: 2, cycle: 1, nostril: 'right' }, fade), 'voice/right_out.opus')
  for (const quiet of [{ ...fade, voice: 'off' }, { ...fade, tradition: 'pure' }])
    for (const kind of [0, 1, 2, 3, 4]) assert.equal(line({ kind, cycle: 1, cue: 'Rest' }, quiet, 300), null)
})
test('each tradition keeps to its own words, and every spoken line has a place in the script', () => {
  const script = read('docs/VOICE_SCRIPT.md')
  for (const tradition of Object.keys(traditions)) {
    const seen = new Set()
    for (let turn = 0; turn < 8; turn++) {
      const words = thought({ voice: 'fade', tradition }, turn)
      if (tradition === 'pure') { assert.equal(words, null); continue }
      assert.ok(words.clip.startsWith(`voice/${tradition}_`))
      assert.ok(script.includes(`| \`${words.clip}\` | ${words.text} |`), words.text)
      seen.add(words.text)
    }
    assert.equal(seen.size, thoughts[tradition].length)
  }
  assert.equal(thought({ voice: 'off', tradition: 'calm' }, 1), null)
  const every = { voice: 'every', tradition: 'calm' }
  for (let cycle = 1; cycle <= 4; cycle++)
    for (const step of [0, 1, 2, 3].flatMap((kind) => [{ kind }, { kind, nostril: 'left' }, { kind, nostril: 'right' }, { kind, hum: true }, { kind, sound: 'A' }])) {
      const file = line({ ...step, cycle }, every)
      if (step.kind % 2) { assert.equal(file, null, 'a hold is silent'); continue }
      assert.ok(script.includes('`' + file + '`'), file)
    }
})
test('a breath rises from nothing, ends just before its count and belongs only to a moving breath', () => {
  for (const breath of Object.values(breaths)) {
    assert.deepEqual([airflow(breath, 0), airflow(breath, AIR_SPAN), airflow(breath, 1)], [0, 0, 0])
    assert.ok(Math.max(...breath.flow) === 1)
  }
  assert.ok(airflow(breaths.in, 0.6) > airflow(breaths.in, 0.1) * 2, 'the breath in gathers')
  assert.ok(airflow(breaths.out, 0.2) > airflow(breaths.out, 0.7) * 2, 'the breath out lets go')
  assert.deepEqual([0, 1, 2, 3, 4].map((kind) => airOf({ kind })), ['in', null, 'out', null, null])
  assert.deepEqual([airOf({ kind: 2, hum: true }), airOf({ kind: 2, sound: 'A' })], [null, null])
})
test('a line that would outlast its breath gives way to a shorter one or to silence', () => {
  const all = Object.fromEntries(['inhale_1', 'inhale_4', 'exhale_1', 'fade_1', 'left_in'].map((name) => {
    const file = `voice/${name}.opus`
    return [file, opusSeconds(readFileSync('app/src/main/assets/' + file))]
  }))
  assert.ok(Math.abs(all['voice/inhale_1.opus'] - 2.14) < 0.02, String(all['voice/inhale_1.opus']))
  assert.equal(fitting('voice/inhale_1.opus', 4, all), 'voice/inhale_1.opus')
  assert.equal(fitting('voice/inhale_1.opus', 1.5, all), 'voice/inhale_4.opus')
  assert.equal(fitting('voice/inhale_1.opus', 1, all), null)
  assert.equal(fitting('voice/fade_1.opus', 2, all), null)
  assert.equal(fitting(null, 2, all), null)
  assert.ok(ends('voice/fade_1.opus', all) > 2)
  assert.throws(() => opusSeconds(new Uint8Array(200)))
  assert.equal(line({ kind: 2, cycle: 7 }, { voice: 'fade', tradition: 'calm' }, 0, 8), 'voice/last_1.opus')
  assert.equal(line({ kind: 0, cycle: 8 }, { voice: 'fade', tradition: 'calm' }, 0, 8), null)
})
test('every bundled recording has a named author and a free licence, and all of them stay small', () => {
  const root = 'app/src/main/assets/'
  const files = ['voice', 'sounds', 'sounds/chants'].filter((d) => existsSync(root + d))
    .flatMap((d) => readdirSync(root + d).filter((f) => /\.(opus|ogg|mp3|wav)$/.test(f)).map((f) => d + '/' + f))
  // A voice line is our own recording. Anything else needs a source.
  assert.deepEqual(files.filter((f) => !f.startsWith('voice/')).sort(), credits.map((c) => c.file).sort())
  assert.ok(files.reduce((n, f) => n + statSync(root + f).size, 0) <= 4 * 1024 * 1024)
  const list = read(root + 'sounds/LICENSES.md')
  for (const c of credits) {
    assert.match(c.license, /^(CC0 1\.0|CC BY 4\.0)$/)
    assert.ok(list.includes(`| \`${c.file}\` | ${c.title} | ${c.author} | ${c.license} | ${c.url} |`), c.file)
  }
})
test('the phone draws the same background as the page and lets it breathe', () => {
  const dir = mkdtempSync(join(tmpdir(), 'bed-'))
  try {
    writeFileSync(join(dir, 'Print.java'), `package com.pranatma.app;
public class Print { public static void main(String[] a) throws Exception {
  java.io.DataOutputStream out = new java.io.DataOutputStream(new java.io.BufferedOutputStream(new java.io.FileOutputStream(a[0])));
  for (int i = 1; i < 4; i++) for (short s : Bed.draw(a[i])) out.writeShort(s);
  out.close();
  Bed.Breath breath = new Bed.Breath(.38); breath.use(new short[][] {Bed.draw(a[1]), Bed.draw(a[2])});
  short[] slice = new short[Bed.RATE * 2];
  StringBuilder levels = new StringBuilder();
  for (int i = 0; i < 14; i++) {
    if (i == 2 || i == 6) breath.toward(1, 4);
    if (i == 4 || i == 8) breath.toward(.38, 4);
    if (i == 12) breath.leaving = true;
    boolean more = breath.fill(slice, 1);
    double sum = 0; int peak = 0; for (short s : slice) { sum += s * s; peak = Math.max(peak, Math.abs(s)); }
    levels.append(Math.round(Math.sqrt(sum / slice.length))).append(' ').append(peak).append(' ').append(more ? 1 : 0).append(' ');
  }
  System.out.println(levels);
  for (int i = 4; i < a.length; i++) System.out.println(Bed.parse(a[i]) == null);
} }`)
    const java = 'app/src/main/java/com/pranatma/app/'
    execFileSync('javac', ['-d', dir, resolve(java + 'Bed.java'), join(dir, 'Print.java')])
    const texts = [recipe('tanpura', 146.83), recipe('hearth', 110), recipe('ocean', 110)]
    const bad = ['', 'p1,1', 'x1,1,1,1,1,1,1', 'p99999,1,0,0,0,0,0', 'pNaN,1,0,0,0,0,0', 'a30,180,1,0,0,0,0,9999', 'p110,1,0,6,0,0,0', texts[0] + ';', Array(60).fill('p110,1,0,0,0,0,0').join(';')]
    const out = execFileSync('java', ['-cp', dir, 'com.pranatma.app.Print', join(dir, 'pcm'), ...texts, ...bad], { encoding: 'utf8' }).trim().split('\n')
    const pcm = readFileSync(join(dir, 'pcm')), size = LOOP * LOOP_RATE
    for (const [n, text] of texts.entries()) {
      const [left, right] = draw(text)
      let off = 0
      for (let i = 0; i < size; i += 7) {
        const at = (n * size + i) * 4
        off = Math.max(off, Math.abs(pcm.readInt16BE(at) / 32767 - left[i]), Math.abs(pcm.readInt16BE(at + 2) / 32767 - right[i]))
      }
      assert.ok(off < 0.002, `loop ${n} differs by ${off}`)
    }
    const levels = out[0].trim().split(' ').map(Number), at = (s) => levels[s * 3]
    assert.ok(at(3) > at(1) * 1.5, 'opens with the breath in: ' + levels)
    assert.ok(at(5) < at(3), 'settles with the breath out')
    for (let s = 0; s < 14; s++) assert.ok(levels[s * 3 + 1] < 20000, 'never clips')
    assert.equal(levels[13 * 3 + 2], 0)
    assert.equal(at(13), 0)
    assert.deepEqual(out.slice(1), bad.map(() => 'true'))
  } finally { rmSync(dir, { recursive: true, force: true }) }
})

test('every line in the voice script has a recording, and no recording is a stranger', () => {
  const lines = [...read('docs/VOICE_SCRIPT.md').matchAll(/^\| `(voice\/\w+\.opus)`/gm)].map((m) => m[1]).sort()
  assert.deepEqual(readdirSync('app/src/main/assets/voice').map((f) => 'voice/' + f).sort(), lines)
  assert.equal(lines.length, 227)
})
