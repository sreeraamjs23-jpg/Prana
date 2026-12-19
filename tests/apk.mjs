import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import test from 'node:test'

const apk = 'app/build/outputs/apk/debug/app-debug.apk'
const web = 'app/build/web'
const unpack = (...args) => execFileSync('unzip', args, { maxBuffer: 4 * 1024 * 1024 })
const files = unpack('-Z1', apk).toString().trim().split('\n')

test('every packaged web asset matches the tested offline build byte for byte', () => {
  const assets = readdirSync(web, { recursive: true, withFileTypes: true })
    .filter((file) => file.isFile())
    .map((file) => join(file.parentPath, file.name).slice(web.length + 1))
  assert.ok(assets.includes('factory.js'))
  assert.deepEqual(
    files.filter((f) => f.startsWith('assets/')).sort(),
    assets.map((f) => 'assets/' + f).sort(),
  )
  for (const name of assets) {
    const bytes = unpack('-p', apk, 'assets/' + name)
    assert.ok(bytes.equals(readFileSync(join(web, name))), name)
  }
})

test('Java-only shell avoids unused Kotlin runtime and private build inputs', () => {
  assert.equal(
    files.some((f) => f.endsWith('.kotlin_builtins')),
    false,
  )
  assert.equal(
    files.some((f) => /\.(jks|keystore|map|env)$/.test(f)),
    false,
  )
})
