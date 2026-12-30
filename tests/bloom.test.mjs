import test from 'node:test'
import assert from 'node:assert/strict'
import { pose, radius } from '../app/folds.mts'
import { motion, weave } from '../app/motion.mts'
import { characters } from '../app/discovery.mts'
const sample = (t, out = false) => pose(t * t * (3 - 2 * t), out)
test('the aperture leads the rim and the six folds unfurl beyond a scale or rotation', () => {
  const a = sample(0),
    b = sample(0.5),
    c = sample(1)
  assert.ok(c.inner / c.outer - a.inner / a.outer > 0.07)
  assert.ok((b.inner - a.inner) / (c.inner - a.inner) > (b.outer - a.outer) / (c.outer - a.outer))
  assert.ok(b.outer > sample(0.5, true).outer)
  const profile = (p) =>
    Array.from({ length: 360 }, (_, i) => radius(p, (i * Math.PI) / 180, 1, 0) / p.outer)
  const rough = (line) =>
    line.reduce(
      (total, r, i) => total + Math.abs(line[(i + 1) % 360] + line[(i + 359) % 360] - 2 * r),
      0,
    )
  assert.ok(rough(profile(c)) < rough(profile(a)) * 0.8)
  assert.ok(c.gap > a.gap)
  const r = profile(a)
  assert.equal(r.filter((v, i) => v > r[(i + 1) % 360] && v >= r[(i + 359) % 360]).length, 6)
})
test('unfold and gather meet at rest with zero radial velocity and a protected centre', () => {
  for (const t of [0, 1]) {
    assert.deepEqual(sample(t), sample(t, true))
    for (const out of [false, true]) {
      const near = sample(t ? 0.9999 : 0.0001, out)
      assert.ok(Math.abs(near.outer - sample(t).outer) < 0.00001)
    }
  }
  for (const out of [false, true])
    for (let i = 0; i <= 20; i++) {
      const p = sample(i / 20, out)
      for (let j = 0; j <= 20; j++)
        for (let k = 0; k < 120; k++)
          for (const layer of [0, 1]) {
            const r = radius(p, (k * Math.PI) / 60, j / 20, layer)
            assert.ok(r >= 72 && r < 186)
          }
    }
})

test('every orb opens smoothly, meets itself at both turns and never shrinks on an inhale', () => {
  for (const id of [null, ...characters.map((c) => c.id)]) {
    const w = weave(id)
    for (const level of [0, 1]) assert.deepEqual(motion(w, level, false), motion(w, level, true), id + ' turn ' + level)
    let before = motion(w, 0, false)
    for (let i = 1; i <= 200; i++) {
      const now = motion(w, i / 200, false)
      assert.ok(now.scale > before.scale && now.inner > before.inner, id + ' grows')
      for (const key of ['scale', 'inner', 'apart', 'ember', 'silk']) assert.ok(Math.abs(now[key] - before[key]) < 0.2, id + key)
      for (const layer of [0, 1]) assert.ok(Math.abs(now.turn[layer] - before.turn[layer]) < 0.5)
      assert.ok(now.ember > 0 && now.ember <= 1.01 && now.silk > 0 && now.silk <= 1)
      before = now
    }
  }
})
test('each character has its own weave and motion, and unknown names use the plain orb', () => {
  const ids = characters.map((c) => c.id)
  const seen = new Set(ids.map((id) => JSON.stringify(motion(weave(id), 0.5, false))))
  assert.equal(seen.size, ids.length)
  for (const bad of ['constructor', '__proto__', 'robot', '', null, undefined]) assert.equal(weave(bad), weave(null))
  const at = (id, level) => motion(weave(id), level, false)
  assert.ok(at('alchemist', 0).apart > 10 && at('alchemist', 1).apart === 0, 'scattered layers gather')
  assert.equal(at('architect', 1).turn[0], -at('architect', 1).turn[1])
  assert.ok(Math.abs(at('spark', 1).turn[0]) > 4 * Math.abs(at('giant', 1).turn[0]))
  assert.deepEqual(at('vessel', 1).turn.map(Math.abs), [0, 0])
})
