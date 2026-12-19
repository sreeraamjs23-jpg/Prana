import test from 'node:test'
import assert from 'node:assert/strict'
import { pose, radius } from '../app/folds.mts'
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
