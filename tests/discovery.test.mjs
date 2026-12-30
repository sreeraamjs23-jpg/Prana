import test from 'node:test'
import assert from 'node:assert/strict'
import { characters, suggest, restorePath, matched, grown } from '../app/discovery.mts'
test('all combinations of the four prompts, skips, overrides and quiet choice', () => {
  assert.equal(new Set(characters.map((c) => c.id)).size, 6)
  assert.deepEqual(
    characters.map((c) => [c.id, c.name, c.title, c.counts.join(), c.deeper.join()]),
    [
      ['spark', 'Agni', 'The Night Fire', '3,6', '3,2,6,0'],
      ['giant', 'Sūrya', 'The Dawn', '4,4', '4,2,4,0'],
      ['alchemist', 'Ekāgra', 'The Weaver', '4.5,4.5', '4,4,4,4'],
      ['sentinel', 'Śānti', 'The Bell', '4,6', '3,3,6,0'],
      ['architect', 'Dhairya', 'The Pillar', '5.5,5.5', '4,4,4,0'],
      ['vessel', 'Ojas', 'The Vessel', '5,7', '4,7,8,0'],
    ],
  )
  for (const key of ['counts', 'deeper', 'practice', 'color']) assert.equal(new Set(characters.map((c) => String(c[key]))).size, 6, key)
  // A feeling settles the open wishes only: energy, steady and let go.
  const leaning = { 3: [3, 5, 2, 3], 4: [4, 1, 4, 4], 5: [3, 1, 2, 5] }
  for (let first = -1; first < 4; first++)
    for (let goal = -1; goal < 6; goal++)
      for (let duration = -1; duration < 4; duration++)
        for (let pace = -1; pace < 3; pace++)
          for (let manual = -1; manual < 6; manual++)
            for (const quiet of [false, true]) {
              const s = suggest([first, goal, duration, pace], manual, quiet)
              const index = manual >= 0 ? manual : goal >= 0 ? (leaning[goal]?.[first] ?? goal) : first
              assert.equal(s.character, characters[index]?.id ?? null)
              assert.equal(s.minutes, [1, 5, 12, 20][duration] ?? 1)
              assert.equal(s.paced, pace === 0)
              assert.equal(s.quiet, quiet)
              assert.equal(s.prompt, first >= 0 ? first : null)
              assert.equal(
                s.source,
                manual >= 0 ? 'manual' : goal >= 0 ? 'goal' : first >= 0 ? 'feeling' : 'browse',
              )
            }
})
test('restoration allows only known values, never answers or breath samples', () => {
  const good = {
    version: 1,
    character: characters[2].id,
    minutes: 12,
    paced: true,
    quiet: true,
    anchor: 'evening',
    spark: '2026-12-19',
    start: [2.5, 2.5],
  }
  assert.deepEqual(restorePath({ ...good, answers: [2], seconds: 8 }), good)
  for (const bad of [
    null,
    {},
    1,
    { version: 2 },
    { version: 1, character: '<script>', minutes: -2, paced: 1, quiet: 1, anchor: 'x', spark: 'no' },
  ]) {
    assert.deepEqual(restorePath(bad), {
      version: 1,
      character: null,
      minutes: 1,
      paced: true,
      quiet: false,
      anchor: null,
      spark: null,
      start: null,
    })
  }
})
test('a matched start keeps the character’s shape, is never harder and never too short', () => {
  const agni = characters[0]
  assert.deepEqual(matched(agni, [1.5, 3, 1.5]), [2, 3.5])
  assert.deepEqual(matched(agni, [2.4, 5.1, 2.6]), [2.5, 5])
  assert.deepEqual(matched(agni, [6, 12, 7]), [3, 6])
  for (const slip of [[0.1, 3, 2], [2, 0, 2], [2, 40, 2], [2, 3], [NaN, 3, 2]]) assert.equal(matched(agni, slip), null)
  for (const c of characters)
    for (const breath of [0.5, 1, 2, 3, 5, 9]) {
      const [a, b] = matched(c, [breath, breath, breath])
      assert.ok(a >= 2 && b >= a && a <= c.counts[0] && b <= c.counts[1], c.name)
    }
})
test('a matched start grows gently into the full rhythm within a week', () => {
  for (const c of characters) {
    const start = matched(c, [1, 1, 1])
    let last = start
    assert.deepEqual([...grown(c, start, 1)], start)
    for (let day = 2; day <= 21; day++) {
      const next = grown(c, start, day)
      assert.ok(next[0] - last[0] >= 0 && next[0] - last[0] <= 0.5 && next[1] >= last[1] && next[1] - last[1] <= 0.5, c.name + day)
      last = next
    }
    assert.deepEqual([...grown(c, start, 8)], [...c.counts])
    assert.deepEqual([...grown(c, null, 1)], [...c.counts])
  }
})
test('only a softer start for the same character survives storage', () => {
  const saved = (start, character = 'spark') => restorePath({ version: 1, character, start }).start
  assert.deepEqual(saved([2, 4.5]), [2, 4.5])
  for (const bad of [[3, 6], [4, 6], [2.3, 5], [1, 5], [2], '2,4', [2, '4'], null]) assert.equal(saved(bad), null)
  assert.equal(saved([2, 4], null), null)
})
test('six distinct self-contained portrait illustrations and an ember', async () => {
  const { art } = await import('../app/portraits.mts')
  const images = [...characters.map((c) => art(c.id, c.color)), art('ember', '#ffbf68')]
  assert.equal(new Set(images).size, 7)
  for (const img of images) {
    assert.match(img, /^data:image\/svg\+xml,/)
    const svg = decodeURIComponent(img)
    assert.match(svg, /viewBox="0 0 320 320"/)
    assert.doesNotMatch(svg, /<script|<image|foreignObject|href="(?!#)/i)
  }
})
