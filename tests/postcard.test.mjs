import test from 'node:test'
import assert from 'node:assert/strict'
import { paint, WIDTH, HEIGHT, MARGIN } from '../app/postcard.mts'

// A pen that remembers where words land. Letters are as wide as the widest in the real fonts.
function pen() {
  const words = []
  const base = { font: '', words, measureText: (t) => ({ width: t.length * Number(/(\d+(?:\.\d+)?)px/.exec(base.font)[1]) * 0.62 }) }
  const ctx = new Proxy(base, {
    get(target, key) {
      if (key === 'fillText') return (text, x, y) => words.push({ text, x, y, width: base.measureText(text).width, font: base.font })
      if (key in target) return target[key]
      if (/^create(Linear|Radial)Gradient$/.test(key)) return () => ({ addColorStop() {} })
      return () => {}
    },
    set(target, key, value) { target[key] = value; return true },
  })
  return ctx
}
const long = 'Ujjāyī and the exceptionally long name of a practice that nobody shortened for this picture'
for (const look of ['dusk', 'dawn'])
  test(`${look} cards keep every word inside the gold border`, () => {
    for (const [big, small] of [[['I paused', 'for 23 h 59 m.'], [long, long, long]], [['I kept', 'returning.'], []]]) {
      const ctx = pen()
      paint(ctx, { key: 'k', eyebrow: 'Cycle 99 · Day 21 of 21', big, small, text: '' }, { look, link: 'https://pranatma.com/', ring: 21, laurel: true })
      const drawn = ctx.words.map((w) => w.text)
      for (const line of [...big, ...small, 'pranatma.com']) assert.ok(drawn.includes(line), line)
      for (const w of ctx.words) {
        assert.ok(w.width <= WIDTH - 2 * MARGIN, w.text)
        assert.ok(w.y > MARGIN && w.y < HEIGHT - MARGIN, w.text)
      }
      const rows = ctx.words.map((w) => w.y)
      assert.deepEqual(rows, [...rows].sort((a, b) => a - b))
    }
  })
