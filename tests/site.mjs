import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync, existsSync, readdirSync } from 'node:fs'
import { resolve, extname } from 'node:path'
import { createServer } from 'node:http'
import { chromium } from 'playwright-core'

const dir = resolve('build/site')
const read = (file) => readFileSync(resolve(dir, file), 'utf8')
const routes = [
  '',
  'equal-breathing',
  'alternate-nostril-breathing',
  'humming-bee-breath',
  'long-exhale',
  'resonance-breathing',
  'breathing-for-sleep',
  'breathing-for-focus',
  'breathing-for-stress',
  'pranayama',
  '21-day-journey',
  'about',
  'privacy',
  'safety',
  'install',
]
test('Breathloom launch bundle has crawlable answers, unique metadata, validated links and no debug files', () => {
  assert.ok(existsSync(dir + '/index.html'), 'missing public website')
  assert.ok(existsSync(dir + '/loom.webp'), 'serve artwork without a main-thread render')
  assert.ok(read('index.html').includes('id="moreGuides"'))
  assert.ok(read('app/index.html').includes('rel="manifest"'))
  for (const [img, limit] of [
    ['loom.webp', 490000],
    ['small.webp', 210000],
    ['lake.webp', 165000],
  ]) {
    assert.ok(readFileSync(resolve(dir, img)).length < limit, img + ' over transfer budget')
  }
  const sitemap = read('sitemap.xml')
  assert.ok(read('robots.txt').includes('Sitemap: https://'))
  const titles = new Set(),
    descriptions = new Set()
  for (const route of routes) {
    const file = route ? route + '/index.html' : 'index.html'
    const html = read(file)
    assert.equal(html.match(/<h1[ >]/g)?.length, 1, route)
    assert.match(html, /Breathloom/)
    const canonical = html.match(/rel="canonical" href="(https:[^"]+)"/)[1]
    assert.ok(sitemap.includes('<loc>' + canonical + '</loc>'), route)
    assert.ok(canonical.endsWith('/' + (route ? route + '/' : '')))
    assert.ok(html.includes('property="og:image"'))
    titles.add(html.match(/<title>([^<]+)<\/title>/)[1])
    descriptions.add(html.match(/name="description" content="([^"]+)"/)[1])
    const data = JSON.parse(html.match(/application\/ld\+json">([\s\S]+?)<\/script>/)[1])
    assert.ok(data['@graph'].some((x) => x.url === canonical))
    for (const [, url] of html.matchAll(/(?:href|src)="([^"]+)"/g)) {
      if (url.startsWith('https:') || url.startsWith('#')) continue
      const path = new URL(url, 'https://local/' + file).pathname
      assert.ok(existsSync(dir + path + (path.endsWith('/') ? 'index.html' : '')), route + ' ' + url)
    }
  }
  assert.equal(titles.size, routes.length)
  assert.equal(descriptions.size, routes.length)
  assert.match(read('app/index.html'), /Breathloom/)
  assert.match(read('app/index.html'), /manifest.webmanifest/)
  assert.ok(
    !/\.apk|\.jks|\.aab|\.keystore|\.env|\.zip|\.git\//i.test(
      readdirSync(dir, { recursive: true }).join(' '),
    ),
  )
  assert.equal(read('index.html').includes('Layāra'), false)
})
test('Responsive discovery, one minute practice, pause, feedback, in-app history, guide and offline reload', async (t) => {
  const server = createServer((req, res) => {
    const path = decodeURIComponent(new URL(req.url, 'http://local').pathname)
    const name = resolve(dir, '.' + path + (path.endsWith('/') ? 'index.html' : ''))
    if (!name.startsWith(dir + '/') || !existsSync(name)) {
      res.writeHead(404)
      res.end()
      return
    }
    res.setHeader(
      'Content-Type',
      {
        '.html': 'text/html; charset=utf-8',
        '.js': 'text/javascript',
        '.css': 'text/css',
        '.svg': 'image/svg+xml',
        '.webmanifest': 'application/manifest+json',
      }[extname(name)] || 'application/octet-stream',
    )
    res.end(readFileSync(name))
  })
  await new Promise((done) => server.listen(0, '127.0.0.1', done))
  t.after(() => server.close())
  const url = 'http://127.0.0.1:' + server.address().port + '/'
  const browser = await chromium.launch({
    executablePath:
      process.env.CHROMIUM_PATH || (existsSync('/usr/bin/chromium') ? '/usr/bin/chromium' : undefined),
  })
  t.after(() => browser.close())
  const context = await browser.newContext({ reducedMotion: 'reduce' })
  const p = await context.newPage()
  p.setDefaultTimeout(5500)
  const errors = []
  p.on('pageerror', (e) => errors.push(e.message))
  await p.goto(url)
  for (const width of [320, 390, 768, 1440]) {
    await p.setViewportSize({ width, height: 810 })
    assert.ok(
      await p.evaluate(() => {
        const mark = document.querySelector('#orb > img').getBoundingClientRect()
        const ring = document.querySelector('#orb .threads').getBoundingClientRect()
        return Math.abs(mark.y + mark.height / 2 - ring.y - ring.height / 2) < 2
      }),
      'lotus is centred on the light at ' + width,
    )
    assert.ok(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth), String(width))
  }
  assert.equal(await p.locator('#cards a:visible').count(), 3)
  await p.click('#moreGuides')
  assert.equal(await p.locator('#cards a:visible').count(), 8)
  await p.locator('[data-filter="Sleep"]').click()
  assert.equal(await p.locator('#cards a:visible').count(), 1)
  await p.locator('[data-filter="All"]').click()
  await p.clock.install()
  await p.click('#start')
  await p.clock.runFor(3200)
  assert.match(await p.innerText('#phase'), /Exhale/)
  await p.evaluate(() => window.dispatchEvent(new Event('blur')))
  assert.match(await p.innerText('#pause'), /Resume/)
  await p.clock.fastForward(65000)
  assert.equal(await p.evaluate(() => localStorage.sessions), undefined)
  await p.click('#pause')
  await p.clock.fastForward(62000)
  await p.click('[data-feeling=Calmer]')
  assert.equal(await p.evaluate(() => JSON.parse(localStorage.sessions).length), 1)
  await p.click('#done')
  await p.click('#orb')
  assert.match(await p.innerText('#phase'), /Inhale/)
  await p.click('#end')
  assert.equal(await p.evaluate(() => JSON.parse(localStorage.sessions).length), 1)
  await p.close()
  const phone = await context.newPage()
  await phone.setViewportSize({ width: 360, height: 740 })
  phone.setDefaultTimeout(7500)
  phone.on('pageerror', (e) => errors.push(e.message))
  for (const route of routes.slice(1)) {
    await phone.goto(url + route + '/')
    assert.ok(await phone.evaluate(() => document.documentElement.scrollWidth <= innerWidth), route)
  }
  await phone.goto(url + 'alternate-nostril-breathing/')
  await phone.click('a[href$="#practice=anulom-vilom"]')
  assert.match(await phone.innerText('#details'), /thumb/)
  await phone.click('#dismiss')
  await phone.click('[data-tab=practice]')
  await phone.click('#showHistory')
  assert.match(await phone.innerText('#history'), /Calmer/)
  await phone.waitForFunction(() => !!navigator.serviceWorker.controller)
  await phone.context().setOffline(true)
  await phone.reload()
  assert.ok(await phone.locator('#beginPlan').isVisible())
  assert.deepEqual(errors, [])
})
