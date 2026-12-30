import test from 'node:test'
import assert from 'node:assert/strict'
import { characters, suggest, restorePath, Ember } from '../app/discovery.mts'
test('all combinations of the four prompts, skips, overrides and quiet choice', () => {
  assert.equal(new Set(characters.map((c) => c.id)).size, 6)
  assert.deepEqual(
    characters.map((c) => [c.id, c.name, c.title, c.counts.join(), c.deeper.join()]),
    [
      ['spark', 'Agni', 'The Flame', '3,6', '3,2,6,0'],
      ['giant', 'Sūrya', 'The Dawn', '4,4', '4,2,4,0'],
      ['alchemist', 'Ekāgra', 'The Weaver', '3,3', '4,4,4,4'],
      ['sentinel', 'Śānti', 'The Bell', '4,6', '3,3,6,0'],
      ['architect', 'Dhairya', 'The Pillar', '5.5,5.5', '4,4,4,0'],
      ['vessel', 'Ojas', 'The Vessel', '5,7', '4,7,8,0'],
    ],
  )
  for (const key of ['counts', 'deeper', 'practice', 'color']) assert.equal(new Set(characters.map((c) => String(c[key]))).size, 6, key)
  for (let first = -1; first < 4; first++)
    for (let goal = -1; goal < 6; goal++)
      for (let duration = -1; duration < 4; duration++)
        for (let pace = -1; pace < 3; pace++)
          for (let manual = -1; manual < 6; manual++)
            for (const quiet of [false, true]) {
              const s = suggest([first, goal, duration, pace], manual, quiet)
              const index = manual >= 0 ? manual : goal >= 0 ? goal : first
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
      paced: false,
      quiet: false,
      anchor: null,
      spark: null,
    })
  }
})
test('ember discards slips, cancellation and stale releases, rounds once and clears', () => {
  const m = new Ember()
  m.begin(0)
  assert.equal(m.finish(90), null)
  m.begin(200)
  m.cancel()
  assert.equal(m.finish(1500), null)
  m.begin(3000)
  assert.equal(m.finish(7198), 4.2)
  assert.equal(m.finish(8290), null)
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
