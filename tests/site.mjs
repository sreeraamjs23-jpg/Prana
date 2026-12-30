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
  'terms',
  'safety',
  'app',
  'answers',
  'channels',
  'breathing-timer',
]
test('Prāṇātma launch bundle has crawlable answers, unique metadata, validated links and no debug files', () => {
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
    assert.match(html, /Prāṇātma/)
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
  assert.match(read('app/index.html'), /Prāṇātma/)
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
  assert.ok(
    await p.evaluate(
      () =>
        document.querySelector('#motion').getBoundingClientRect().bottom <=
        document.querySelector('#exercises').getBoundingClientRect().top,
    ),
    'animation control clears exercise directory',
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
    assert.match(await phone.innerText('h1'), /Prāṇātma for Android/)
  }
  await phone.goto(url + 'alternate-nostril-breathing/')
  await phone.click('#start')
  assert.equal(await phone.innerText('#phase'), 'Inhale left')
  await phone.click('#pause')
  await phone.click('#natural')
  assert.equal(await phone.innerText('#count'), '')
  assert.equal(await phone.innerText('#phase'), 'Paused')
  await phone.click('#end')
  await phone.click('.practice-actions a')
  assert.equal(new URL(phone.url()).pathname, '/breathing-timer/')
  assert.equal(await phone.inputValue('#rhythm'), 'sides')
  assert.equal(await phone.inputValue('#minutes'), '2')
  assert.match(await phone.innerText('#cueHelp'), /blocked/)
  await phone.clock.install()
  await phone.click('#start')
  for (const cue of ['Inhale left', 'Exhale right', 'Inhale right', 'Exhale left']) {
    assert.equal(await phone.innerText('#phase'), cue)
    await phone.clock.fastForward(4000)
  }
  await phone.click('#end')
  await phone.selectOption('#rhythm', 'hum')
  await phone.click('#start')
  await phone.clock.fastForward(4250)
  assert.equal(await phone.innerText('#phase'), 'Hum')
  await phone.click('#end')
  await phone.goto(url + 'breathing-timer/#rhythm=bad&minutes=-40')
  assert.equal(await phone.inputValue('#rhythm'), '3-3')
  assert.equal(await phone.inputValue('#minutes'), '1')
  await phone.setViewportSize({ width: 320, height: 568 })
  await phone.goto(url + 'breathing-timer/')
  assert.ok(
    await phone.evaluate(
      () => document.getElementById('start').getBoundingClientRect().bottom <= innerHeight,
    ),
  )
  await phone.selectOption('#rhythm', 'custom')
  await phone.selectOption('#inhale', '2.5')
  await phone.selectOption('#exhale', '4.5')
  await phone.click('#start')
  await phone.clock.fastForward(2650)
  assert.equal(await phone.innerText('#phase'), 'Exhale')
  await phone.click('#end')
  for (const [slug, , , , minutes] of practices) {
    await phone.goto(url + slug + '/')
    await phone.click('#start')
    assert.equal(await phone.innerText('#left'), 60 * minutes + ' seconds left', slug)
    assert.ok(
      await phone.evaluate(
        () => document.getElementById('pause').getBoundingClientRect().bottom <= innerHeight,
      ),
      slug,
    )
    if (slug === 'resonance-breathing') {
      await phone.clock.fastForward(5000)
      assert.equal(await phone.innerText('#phase'), 'Inhale')
      await phone.clock.fastForward(700)
      assert.equal(await phone.innerText('#phase'), 'Exhale')
    }
    await phone.clock.fastForward(minutes * 60000 + 1000)
    assert.ok(await phone.locator('#done').isVisible(), slug)
    await phone.click('#done')
  }
  await phone.goto(url + 'app/')
  await phone.click('[data-screen="3"]')
  assert.ok(await phone.locator('img[src$="history.webp"]').isVisible())
  assert.equal(await phone.locator('#people button').count(), 6)
  await phone.click('[aria-label="Quiet Sentinel"]')
  await phone.click('#nextDay')
  assert.equal(await phone.innerText('#personName'), 'Quiet Sentinel')
  assert.equal(await phone.innerText('#dayLabel'), 'Day 2 of 21')
  await phone.fill('#address', 'test@example.com')
  await phone.locator('#notify button').click()
  assert.match(await phone.innerText('#notice'), /not sent or saved/)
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
    ['equal-breathing', 'Sama Vṛtti'],
    ['humming-bee-breath', 'Bhramari'],
  ]) {
    const title = read(slug + '/index.html').match(/<title>(.*?)<\/title>/)[1]
    assert.ok(title.includes(term), title)
  }
  const full = read('llms-full.txt')
  assert.ok(full.includes('December 2026'))
  assert.ok(!full.includes('app/#'))
})

test('Prāṇātma links to its Play announcement and the official accounts on every page', () => {
  const launch = read('app/index.html')
  assert.ok(launch.includes('December 2026'), 'missing Play announcement')
  assert.ok(!existsSync(dir + '/app/app.js'))
  assert.ok(!existsSync(dir + '/app/manifest.webmanifest'))
  for (const path of routes) {
    const html = read(path ? path + '/index.html' : 'index.html')
    assert.ok(
      !/Breathloom|href="[^"]*app\/#|Open app|Install app|play\.google\.com/.test(html),
      path,
    )
    assert.ok(html.includes('app/">Android app</a>'), path)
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

test('Every practice opens a configured timer and the landing page has a motion control', () => {
  assert.ok(read('index.html').includes('id="living"'), 'live orb canvas')
  assert.ok(read('index.html').includes('id="motion"'))
  const expected = ['4-4', '3-4', 'natural', 'sides', 'hum', 'resonance', '4-4', 'natural']
  for (const [i, [slug, , , , minutes]] of practices.entries()) {
    const page = read(slug + '/index.html')
    assert.ok(
      page.includes(
        '../breathing-timer/#rhythm=' +
          expected[i] +
          '&amp;minutes=' +
          minutes +
          '&amp;practice=' +
          slug,
      ),
      slug,
    )
  }
})

test('Website has Android signup, accurate identity, legal links and playable practices', () => {
  assert.ok(existsSync(dir + '/terms/index.html'), 'missing terms')
  for (const route of routes) {
    const html = read(route ? route + '/index.html' : 'index.html')
    assert.ok(!/this year/i.test(html), route)
    assert.ok(html.includes('terms/">Terms'))
    assert.ok(html.includes('Android app</a>'))
    assert.ok(html.includes('mailto:kognitivlabs@gmail.com'))
  }
  assert.ok(read('about/index.html').includes('@layarabreath'))
  assert.ok(read('privacy/index.html').includes('Effective'))
  const app = read('app/index.html')
  assert.ok(app.includes('type="email"') && app.includes('December 2026'))
  assert.ok(app.includes('id="companions"'))
  for (const [slug, , , , min] of practices) {
    const html = read(slug + '/index.html')
    assert.ok(html.includes('id="start"') && html.includes('data-minutes="' + min + '"'), slug)
  }
})

test('Launch edge keeps the canonical path, rejects invalid signups and stores duplicates only once', async () => {
  const { default: worker } = await import('../site/edge.mjs')
  const { DatabaseSync } = await import('node:sqlite')
  const db = new DatabaseSync(':memory:')
  db.exec(readFileSync('site/launch.sql', 'utf8'))
  const env = {
    SIGNUP_LIMIT: { limit: async () => ({ success: true }) },
    DB: {
      prepare: (sql) => ({ bind: (...values) => ({ run: () => db.prepare(sql).run(...values) }) }),
    },
  }
  const redirect = await worker.fetch(
    new Request('https://www.pranatma.com/long-exhale/?ref=book'),
    env,
  )
  assert.equal(redirect.status, 308)
  assert.equal(redirect.headers.get('Location'), 'https://pranatma.com/long-exhale/?ref=book')
  const join = (email, origin = 'https://pranatma.com') =>
    worker.fetch(
      new Request('https://launch.pranatma.com/notify', {
        method: 'POST',
        headers: { Origin: origin, 'content-type': 'application/json' },
        body: JSON.stringify({ email }),
      }),
      env,
    )
  assert.equal((await join('wrong')).status, 400)
  assert.equal((await join('hi@example.com', 'https://other.invalid')).status, 403)
  for (const email of ['Hello@example.com', 'hello@example.com']) {
    const r = await join(email)
    assert.equal(r.status, 200)
    assert.deepEqual(await r.json(), { accepted: true })
  }
  env.SIGNUP_LIMIT.limit = async () => ({ success: false })
  assert.equal((await join('limit@example.com')).status, 429)
  assert.equal(db.prepare('SELECT COUNT(*) AS n FROM subscribers').get().n, 1)
  db.close()
})

test('The breathing timer is identified as a free browser tool, with no download required', () => {
  const timer = read('breathing-timer/index.html')
  const graph = JSON.parse(timer.match(/application\/ld\+json">([\s\S]+?)<\/script>/)[1])['@graph']
  const tool = graph.find((item) => item['@type'] === 'WebApplication')
  assert.ok(tool?.isAccessibleForFree)
  assert.ok(tool.url.endsWith('/breathing-timer/'))
})

test('Public pages keep the approved support address and social links', () => {
  for (const path of routes) {
    const html = read(path ? path + '/index.html' : 'index.html')
    assert.ok(
      html.includes('mailto:kognitivlabs@gmail.com'),
      'missing public support contact on /' + path,
    )
    assert.ok(html.includes('https://www.instagram.com/layarabreath/'))
    assert.ok(!html.includes('Preview only.'), path)
  }
  const full = read('llms-full.txt')
  assert.ok(full.includes('mailto:kognitivlabs@gmail.com'))
})

test('privacy explains Android data, sharing and separate launch list', () => {
  const policy = read('privacy/index.html')
  for (const item of ['reflections', 'Constellation Cup', 'advertising ID', 'widget', 'Erase local data', '30 days', 'kognitivlabs@gmail.com'])
    assert.ok(policy.includes(item), item)
})
test('every public page limits scripts and connections to the ones it needs', () => {
  for (const route of routes) {
    const html = read(route ? route + '/index.html' : 'index.html')
    const policy = html.match(/<meta http-equiv="Content-Security-Policy" content="([^"]+)">/)?.[1]
    assert.ok(policy, route + ' has no policy')
    assert.match(policy, /default-src 'none'/)
    assert.match(policy, /script-src 'self'(;|$)/)
    assert.match(policy, /connect-src https:\/\/launch\.pranatma\.com(;|$)/)
    assert.match(policy, /base-uri 'none'/)
  }
})
