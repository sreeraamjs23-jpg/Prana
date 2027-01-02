import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { handVideos, quick, standalone, videoFor } from '../app/library.mts'
const record = readFileSync(new URL('../docs/VIDEOS.md', import.meta.url), 'utf8')
const [current, retired] = record.split('## Replaced')
const ids = (text) => new Set([...text.matchAll(/watch\?v=([\w-]{11})(?![\w-])/g)].map((m) => m[1]))
const used = new Set([...[...quick, ...standalone].map(videoFor).filter(Boolean), ...Object.values(handVideos)])

test('every video in the app has a checked entry in docs/VIDEOS.md, and no spare ones', () => {
  assert.equal(used.size, 25)
  assert.deepEqual([...used].sort(), [...ids(current)].sort())
})
test('no replaced video comes back', () => {
  assert.equal(ids(retired).size, 16)
  for (const id of ids(retired)) assert.ok(!used.has(id), id)
})
