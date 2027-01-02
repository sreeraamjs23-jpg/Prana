import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { medal, cup, picture, flatten } from '../app/medals.mts'
import { paths } from '../app/paths.mts'
const source = readFileSync(new URL('../app/src/main/assets/shelf.js', import.meta.url), 'utf8')
const first = [...source.split('const motifs = [')[1].split('\n  ]')[0].matchAll(/'([^']+)'/g)].map((m) => m[1])
const ways = [{ motifs: first, stone: ['#8a2f16', '#12567a', '#54309a'] }, ...paths]
const look = (way, day, more) => ({ tier: Math.floor((day - 1) / 7), emblem: way.motifs[(day - 1) % 7], metal: way.metal, enamel: way.stone[Math.floor((day - 1) / 7)], gems: ((day - 1) % 7) + 1, ...more })

test('every shield and cup on every path draws, differs and stays light', () => {
  assert.equal(first.length, 7)
  const seen = new Set()
  for (const [i, way] of ways.entries()) {
    for (let day = 1; day <= 21; day++) for (const more of [{}, { iron: true }, { small: true }, { level: 3 }]) {
      const svg = medal(look(way, day, more))
      assert.doesNotMatch(svg, /NaN|undefined|Infinity/)
      seen.add(svg)
      // A full shelf is 21 of the small ones.
      const limit = more.small ? 40e3 : more.level ? 140e3 : 90e3
      assert.ok(svg.length < limit, `${i}:${day} ${JSON.stringify(more)} ${svg.length}`)
    }
    for (const more of [{}, { iron: true }, { small: true, level: 1 }]) {
      const svg = cup({ shape: i, emblem: way.motifs[6], metal: way.metal, enamel: way.stone[2], ...more })
      assert.doesNotMatch(svg, /NaN|undefined|Infinity/)
      seen.add(svg)
    }
  }
  assert.equal(seen.size, 4 * (21 * 4 + 3))
})
test('a shield needs only an emblem, a tier and one colour, so more can be added anywhere', () => {
  const svg = medal({ tier: 2, emblem: 'M70 70H130V130H70Z', enamel: '#114433' })
  assert.match(svg, /^<svg /)
  assert.doesNotMatch(svg, /NaN|<filter|<image|href/)
})
test('emblem lines keep their shape and the picture survives its address', () => {
  const [arc] = flatten('M75 100A25 25 0 0 1 125 100')
  assert.ok(arc.points.every(([x, y]) => Math.abs(Math.hypot(x - 100, y - 100) - 25) < 0.01 && y <= 100.01))
  // T continues the last curve on the other side.
  const [wave] = flatten('M60 85Q80 72 100 85T140 85')
  assert.ok(wave.points.some(([, y]) => y < 80) && wave.points.some(([x, y]) => x > 100 && y > 90))
  const svg = medal(look(ways[0], 7))
  const round = decodeURIComponent(picture(svg).split(',').slice(1).join(','))
  assert.equal(round, svg.replace(/\n\s*/g, ''))
  assert.doesNotMatch(picture(svg), /["#<>]/)
})
