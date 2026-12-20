import { practices } from '../site/content.mjs'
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
  'app',
  'answers',
  'channels',
  'breathing-timer',
]
test('Pranatma launch bundle has crawlable answers, unique metadata, validated links and no debug files', () => {
  assert.ok(existsSync(dir + '/index.html'), 'missing public website')
  assert.ok(existsSync(dir + '/loom.webp'), 'serve artwork without a main-thread render')
  assert.ok(read('index.html').includes('id="moreGuides"'))
  assert.ok(read('install/index.html').includes('url=../app/'))
  for (const [img, limit] of [
    ['loom.webp', 490000],
    ['small.webp', 210000],
    ['lake.webp', 165000],
  ]) {
    assert.ok(readFileSync(resolve(dir, img)).length < limit, img + ' over transfer budget')
  }
  if (!process.env.SITE_URL)
    assert.ok(
      read('robots.txt').includes('Sitemap: https://pranatma.com/sitemap.xml'),
      'default release origin should be the actual live website',
    )
  const sitemap = read('sitemap.xml')
  assert.ok(read('robots.txt').includes('Sitemap: https://'))
  const titles = new Set(),
    descriptions = new Set()
  for (const route of routes) {
    const file = route ? route + '/index.html' : 'index.html'
    const html = read(file)
    assert.equal(html.match(/<h1[ >]/g)?.length, 1, route)
    assert.match(html, /Pranatma/)
    const canonical = html.match(/rel="canonical" href="(https:[^"]+)"/)[1]
    assert.ok(sitemap.includes('<loc>' + canonical + '</loc>'), route)
    assert.ok(canonical.endsWith('/' + (route ? route + '/' : '')))
    if (!process.env.SITE_URL) {
      assert.equal(new URL(canonical).origin, 'https://pranatma.com')
      assert.ok(html.includes(`id="publicAddress" value="${canonical}"`))
      assert.ok(!html.includes('.chatgpt.site'), route)
    }
    assert.ok(html.includes('property="og:image"'))
    titles.add(html.match(/<title>([^<]+)<\/title>/)[1])
    descriptions.add(html.match(/name="description" content="([^"]+)"/)[1])
    const data = JSON.parse(html.match(/application\/ld\+json">([\s\S]+?)<\/script>/)[1])
    assert.ok(data['@graph'].some((x) => x.url === canonical))
    for (const [, url] of html.matchAll(/(?:href|src)="([^"]+)"/g)) {
      if (url.startsWith('mailto:') || url.startsWith('https:') || url.startsWith('#')) continue
      const path = new URL(url, 'https://local/' + file).pathname
      assert.ok(
        existsSync(dir + path + (path.endsWith('/') ? 'index.html' : '')),
        route + ' ' + url,
      )
    }
  }
  assert.equal(titles.size, routes.length)
  assert.equal(descriptions.size, routes.length)
  assert.match(read('app/index.html'), /Pranatma/)
  assert.ok(
    !/\.apk|\.jks|\.aab|\.keystore|\.env|\.zip|\.git\//i.test(
      readdirSync(dir, { recursive: true }).join(' '),
    ),
  )
  assert.equal(read('index.html').includes('Layāra'), false)
})
test('Launch film, three useful tips and privacy-safe sharing', () => {
  const home = read('index.html')
  assert.match(home, /id="launchFilm"/)
  assert.ok(readFileSync(dir + '/pranatma.mp4').includes(Buffer.from('ftyp')))
  assert.ok(readFileSync(dir + '/pranatma.mp4').length < 8000000)
  assert.match(home, /preload="none"/)
  assert.equal((home.match(/data-tip=/g) || []).length, 3)
  assert.ok(!home.includes('preview.chatgpt.site'))
  for (const path of routes) {
    const html = read(path ? path + '/index.html' : 'index.html')
    assert.ok(html.includes('id="shareSite"'))
    assert.match(html, /https:\/\/twitter.com\/intent\/tweet/)
    assert.ok(!html.includes('localStorage'))
  }
})
test('Responsive guides, private one-minute preview and legacy Play links', async (t) => {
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
        '.vtt': 'text/vtt',
      }[extname(name)] || 'application/octet-stream',
    )
    res.end(readFileSync(name))
  })
  await new Promise((done) => server.listen(0, '127.0.0.1', done))
  t.after(() => server.close())
  const url = 'http://127.0.0.1:' + server.address().port + '/'
  const browser = await chromium.launch({
    executablePath:
      process.env.CHROMIUM_PATH ||
      (existsSync('/usr/bin/chromium') ? '/usr/bin/chromium' : undefined),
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
    assert.ok(
      await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth),
      String(width),
    )
  }
  assert.equal(await p.locator('#cards a:visible').count(), 3)
  await p.click('#moreGuides')
  assert.equal(await p.locator('#cards a:visible').count(), 8)
  await p.locator('[data-filter="Sleep"]').click()
  assert.equal(await p.locator('#cards a:visible').count(), 1)
  await p.locator('[data-filter="All"]').click()
  await p.setViewportSize({ width: 1440, height: 1060 })
  assert.ok(
    await p.evaluate(
      () =>
        document.querySelector('#exercises h2').getBoundingClientRect().top -
          document.querySelector('#orb').getBoundingClientRect().bottom <
        68,
    ),
    'no oversized empty band before exercise cards',
  )
  await p.click('#shareSite')
  assert.ok(await p.locator('#shareDialog').isVisible())
  await p.keyboard.press('Escape')
  assert.equal(await p.locator('#shareDialog').isVisible(), false)
  await p.click('#watch')
  assert.ok(await p.locator('#launchFilm').isVisible())
  await p.keyboard.press('Escape')
  assert.ok(await p.locator('#launchFilm').evaluate((v) => v.paused))
  await p.locator('[data-tip]').first().locator('summary').click()
  assert.ok(await p.locator('[data-tip] p').first().isVisible())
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
  assert.ok(await p.locator('#done').isVisible())
  assert.equal(await p.evaluate(() => localStorage.sessions), undefined)
  await p.click('#done')
  await p.click('#orb')
  assert.match(await p.innerText('#phase'), /Inhale/)
  await p.click('#end')
  assert.equal(await p.evaluate(() => localStorage.sessions), undefined)
  await p.goto(url + 'breathing-timer/')
  await p.selectOption('#rhythm', '3-4')
  await p.click('#start')
  await p.clock.runFor(3100)
  assert.equal(await p.innerText('#phase'), 'Exhale')
  assert.equal(await p.innerText('#count'), '4')
  await p.clock.runFor(4000)
  assert.equal(await p.innerText('#phase'), 'Inhale')
  await p.clock.fastForward(49500)
  assert.equal(await p.innerText('#phase'), 'Your pace')
  await p.clock.fastForward(4000)
  assert.ok(await p.locator('#done').isVisible())
  await p.click('#done')
  await p.close()
  const phone = await context.newPage()
  await phone.setViewportSize({ width: 360, height: 740 })
  phone.setDefaultTimeout(7500)
  phone.on('pageerror', (e) => errors.push(e.message))
  for (const route of routes.slice(1)) {
    await phone.goto(url + route + '/')
    assert.ok(await phone.evaluate(() => document.documentElement.scrollWidth <= innerWidth), route)
  }
  for (const path of ['app/#explore', 'install/', '#practice=anulom-vilom']) {
    await phone.goto(url + path)
    await phone.waitForURL((u) => u.pathname === '/app/')
    assert.match(await phone.innerText('h1'), /Coming to Google Play this year/)
  }
  await phone.goto(url + 'alternate-nostril-breathing/')
  await phone.click('article .button')
  assert.equal(new URL(phone.url()).pathname, '/app/')
  assert.deepEqual(errors, [])
})

test('Public app, guides and plain text share canonical facts and remain crawlable', () => {
  const home = read('index.html')
  const root = new URL(home.match(/rel="canonical" href="([^"]+)"/)[1])
  const app = read('app/index.html')
  assert.ok(!app.includes('noindex'), 'the Android release page was excluded from search')
  assert.ok(app.includes('rel="canonical" href="' + new URL('app/', root).href + '"'))
  const directory = read('llms.txt'),
    full = read('llms-full.txt')
  assert.ok(!full.includes('<script') && !full.includes('localStorage'))
  for (const phrase of [
    'My Path',
    'Studio',
    'Explore',
    'Inhale left, exhale right',
    'How do I delete my data?',
    'https://www.nhs.uk/',
    'never',
    'History',
  ])
    assert.ok(full.includes(phrase), phrase)
  const urls = Array.from(read('sitemap.xml').matchAll(/<loc>(.*?)<\/loc>/g), (m) => m[1])
  assert.equal(urls.length, new Set(urls).size)
  assert.equal(urls.length, routes.length)
  for (const path of routes) {
    const url = new URL(path ? path + '/' : './', root).href
    const html = read(path ? path + '/index.html' : 'index.html')
    assert.ok(urls.includes(url) && directory.includes(url) && full.includes(url), url)
    assert.ok(!html.includes('noindex') && !html.includes('preview.chatgpt.site'))
    assert.ok(html.includes('llms-full.txt') && html.includes('answers/'))
    assert.match(html, /aria-label="Channels"/)
    for (const label of ['YouTube', 'Instagram', 'X', 'Substack'])
      assert.ok(html.includes('data-channel="' + label + '"'))
    const graph = JSON.parse(html.match(/application\/ld\+json">([\s\S]+?)<\/script>/)[1])['@graph']
    if (practices.some(([slug]) => slug === path)) {
      const guide = graph.find((n) => n['@type'] === 'HowTo')
      assert.ok(guide.step.length >= 3)
      for (const step of guide.step) assert.ok(html.includes(step.text) && full.includes(step.text))
    }
  }
})

test('Guide titles include common technique names, and reading copies report Android availability', () => {
  for (const [slug, term] of [
    ['alternate-nostril-breathing', 'Anulom Vilom'],
    ['equal-breathing', 'Sama Vritti'],
    ['humming-bee-breath', 'Bhramari'],
  ]) {
    const title = read(slug + '/index.html').match(/<title>(.*?)<\/title>/)[1]
    assert.ok(title.includes(term), title)
  }
  const full = read('llms-full.txt')
  assert.ok(full.includes('Coming to Google Play this year'))
  assert.ok(!full.includes('app/#'))
})

test('Pranatma links to its Play announcement and the official accounts on every page', () => {
  const launch = read('app/index.html')
  assert.ok(launch.includes('Coming to Google Play this year'), 'missing Play announcement')
  assert.ok(!existsSync(dir + '/app/app.js'))
  assert.ok(!existsSync(dir + '/app/manifest.webmanifest'))
  for (const path of routes) {
    const html = read(path ? path + '/index.html' : 'index.html')
    assert.ok(
      !/Breathloom|href="[^"]*app\/#|Open app|Install app|play\.google\.com/.test(html),
      path,
    )
    assert.ok(html.includes('app/">Google Play</a>'), path)
    for (const destination of [
      'https://www.youtube.com/@layarabreath',
      'https://www.instagram.com/layarabreath/',
      'https://x.com/layarabreath',
    ]) {
      assert.ok(html.includes('href="' + destination + '"'), destination)
      assert.ok(html.includes('"' + destination + '"'))
    }
    assert.equal((html.match(/data-channel="[^"]+"[^>]*><svg/g) || []).length, 4)
  }
})

test('Practice directory, public contact and discovery files', () => {
  assert.ok(existsSync(dir + '/favicon.ico'), 'standard favicon')
  const ico = readFileSync(dir + '/favicon.ico')
  assert.equal(ico.readUInt16LE(2), 1)
  assert.ok(ico.readUInt16LE(4) >= 3)
  const home = read('index.html')
  const graph = JSON.parse(home.match(/application\/ld\+json">([\s\S]+?)<\/script>/)[1])['@graph']
  const list = graph.find((node) => node['@type'] === 'ItemList')
  assert.equal(list.itemListElement.length, practices.length)
  for (const [slug, name] of practices) {
    assert.ok(
      list.itemListElement.some(
        (item) => item.url.endsWith('/' + slug + '/') && item.name === name,
      ),
    )
    assert.ok(read(slug + '/index.html').includes('id="step-1"'))
  }
  assert.ok(read('llms-full.txt').includes('3 seconds in, 4 seconds out'))
  for (const path of routes) {
    const html = read(path ? path + '/index.html' : 'index.html')
    assert.ok(html.includes('mailto:kognitivlabs@gmail.com'))
    assert.ok(html.includes('favicon.ico'))
    for (const [tag] of html.matchAll(/<img [^>]*>/g)) assert.match(tag, /alt="[^"]{8,}"/)
  }
  if (!process.env.SITE_URL) {
    const key = readFileSync('site/indexnow.txt', 'utf8').trim()
    assert.match(key, /^[0-9a-f]{32}$/)
    assert.equal(read(key + '.txt'), key)
  }
})

test('The film has a discoverable watch page with the real video and transcript', () => {
  const page = read('channels/index.html')
  const graph = JSON.parse(page.match(/application\/ld\+json">([\s\S]+?)<\/script>/)[1])['@graph']
  const film = graph.find((node) => node['@type'] === 'VideoObject')
  assert.ok(film, 'missing video metadata')
  assert.equal(film.duration, 'PT25S')
  assert.ok(page.includes(film.transcript))
  for (const url of [film.contentUrl, film.thumbnailUrl]) {
    const file = new URL(url).pathname.split('/').pop()
    assert.ok(page.includes('../' + file) && existsSync(dir + '/' + file))
  }
})
