import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { readFileSync, readdirSync } from 'node:fs'
import test from 'node:test'

const read = (file) => readFileSync(file, 'utf8')
const java = 'app/src/main/java/com/pranatma/app/'

test('the packaged player only runs its own scripts and can never contact a server', () => {
  const html = read('app/build/web/index.html')
  const policy = html.match(/<meta http-equiv="Content-Security-Policy" content="([^"]+)">/)?.[1]
  assert.ok(policy, 'missing content security policy')
  assert.ok(html.indexOf('Content-Security-Policy') < html.indexOf('<style>'), 'policy precedes content')
  const scripts = [...html.matchAll(/<script>([\s\S]*?)<\/script>/g)].map((m) => m[1])
  assert.equal(scripts.length, 10)
  const allowed = policy.match(/script-src ([^;]+)/)[1].split(' ')
  assert.deepEqual(
    allowed,
    scripts.map((code) => `'sha256-${createHash('sha256').update(code).digest('base64')}'`),
  )
  assert.match(policy, /default-src 'none'/)
  assert.doesNotMatch(policy, /https?:|\*|unsafe-eval|connect-src/)
})

test('a file picker cannot redirect an export into private storage', () => {
  const src = read(java + 'MainActivity.java')
  const result = src.slice(src.indexOf('void onActivityResult'), src.indexOf('class Bridge'))
  const guard = result.indexOf('"content".equals(target.getScheme())')
  assert.ok(guard > 0 && guard < result.indexOf('openOutputStream(target)'))
  assert.doesNotMatch(result, /openOutputStream\(data\.getData/)
})

test('unreadable extras from another app fall back to a normal launch', () => {
  const src = read(java + 'MainActivity.java')
  assert.equal(src.match(/getIntExtra\(/g).length, 1)
  assert.equal(src.match(/getStringExtra\(/g).length, 1)
  assert.match(src, /int preset\(Intent \w+\)[\s\S]{0,160}try[\s\S]{0,120}getIntExtra[\s\S]{0,60}catch \(RuntimeException/)
  assert.match(src, /String section\(Intent \w+\)[\s\S]{0,160}try[\s\S]{0,120}getStringExtra[\s\S]{0,60}catch \(RuntimeException/)
})

test('shared cards expire at startup and reset clears them', () => {
  const provider = read(java + 'CardProvider.java')
  assert.match(provider, /boolean onCreate\(\)[\s\S]{0,160}sweep\(getContext\(\), false\)/)
  assert.match(read(java + 'MainActivity.java'), /void clearCards\(\)[\s\S]{0,120}CardProvider\.sweep\(MainActivity\.this, true\)/)
})

test('CI runs reviewed action revisions without leaving a token in the checkout', () => {
  const workflow = read('.github/workflows/build.yml')
  const uses = [...workflow.matchAll(/uses: (\S+)/g)].map((m) => m[1])
  assert.ok(uses.length)
  for (const action of uses) assert.match(action, /@[a-f0-9]{40}$/, action)
  assert.match(workflow, /permissions:\n {2}contents: read\n/)
  assert.match(workflow, /persist-credentials: false/)
  assert.doesNotMatch(workflow, /pull_request_target|secrets\./)
})

test('every app style and icon belongs to something on screen', () => {
  const assets = 'app/src/main/assets/'
  const css = read(assets + 'style.css').replace(/\/\*[\s\S]*?\*\//g, '')
  const source = [
    ...readdirSync(assets).filter((f) => /\.(js|html)$/.test(f)).map((f) => assets + f),
    ...readdirSync('app').filter((f) => /\.m?ts$/.test(f)).map((f) => 'app/' + f),
  ].map(read).join('\n')
  const names = new Set([...css.matchAll(/(?:^|[{};])([^{};@]+)\{/g)].flatMap((m) => m[1].match(/[.#][a-zA-Z][\w-]*/g) || []))
  assert.ok(names.size > 100)
  const missing = [...names].filter((n) => !new RegExp('(?<![\\w-])' + n.slice(1) + '(?![\\w-])').test(source))
  assert.deepEqual(missing, [])
  const icons = [...read(assets + 'index.html').matchAll(/<symbol\s+id="(\w+)"/g)].map((m) => m[1])
  assert.deepEqual(icons.filter((id) => !new RegExp(`#${id}"|'${id}'`).test(source)), [])
})
