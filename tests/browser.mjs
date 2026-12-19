import test, { before, after } from 'node:test'
import assert from 'node:assert/strict'
import { existsSync } from 'node:fs'
import { resolve, sep } from 'node:path'
import { chromium } from 'playwright-core'

const root = resolve(process.env.PRANA_ASSETS || 'app/build/web')
let browser
before(async () => {
  const executablePath =
    process.env.CHROMIUM_PATH || (existsSync('/usr/bin/chromium') ? '/usr/bin/chromium' : undefined)
  browser = await chromium.launch({ executablePath })
})
after(async () => browser?.close())

// Simulate the packaged file origin without requiring an HTTP server or Android hardware.
// The browser is offline before its very first navigation.
async function open(t, options = {}) {
  const page = await browser.newPage({ viewport: { width: 390, height: 844 }, offline: true })
  const errors = []
  t.after(async () => {
    await page.close()
    assert.deepEqual(errors, [])
  })
  page.on('pageerror', (err) => errors.push(err.message))
  await page.route('**/*', (route) => {
    const url = new URL(route.request().url())
    const file = resolve(root, '.' + decodeURIComponent(url.pathname))
    if (url.origin !== 'https://prana.invalid' || !file.startsWith(root + sep) || !existsSync(file)) {
      errors.push(url.href)
      return route.abort()
    }
    return route.fulfill({ path: file })
  })
  await page.addInitScript(({ denyStorage, android, corrupt }) => {
    if (denyStorage)
      Object.defineProperty(window, 'localStorage', {
        get() {
          throw new Error('denied')
        },
      })
    if (corrupt) {
      localStorage.setItem('sessions', '{"bad":true}')
      localStorage.setItem('bolt', '42')
      localStorage.setItem('rhythm', '{"target":-100}')
    }
    window.pulses = []
    if (android) window.Android = { pulse: (value) => window.pulses.push(value) }
    else Object.defineProperty(navigator, 'vibrate', { value: (pattern) => window.pulses.push(pattern) })
    Object.defineProperty(window, 'AudioContext', { value: undefined })
    // Advance only explicitly delivered frames, so a slow CI host cannot affect the result.
    let time = 0,
      id = 0
    const pending = new Map()
    performance.now = () => time
    window.requestAnimationFrame = (callback) => {
      pending.set(++id, callback)
      return id
    }
    window.cancelAnimationFrame = (key) => pending.delete(key)
    window.frame = (ms) => {
      time += ms
      const callbacks = [...pending.values()]
      pending.clear()
      for (const callback of callbacks) callback(time)
    }
  }, options)
  await page.goto('https://prana.invalid/index.html' + (options.hash || ''))
  return page
}

test('Classic starts offline, skips stale cues and resumes mid-phase without repeating a pulse', async (t) => {
  const page = await open(t, { denyStorage: true })
  const check = await page.evaluate(() => {
    const click = (id) => document.getElementById(id).click()
    const text = (id) => document.getElementById(id).textContent
    const ready = [text('name'), text('phase'), document.getElementById('silk').width]
    click('toggle')
    window.frame(13100)
    const phase = [text('phase'), text('number')]
    window.pausePractice()
    window.frame(50000)
    const frozen = [text('phase'), text('number')]
    click('toggle')
    click('view')
    window.frame(900)
    const wave = [text('phase'), text('number'), !document.getElementById('trace').hidden]
    return { ready, phase, frozen, wave, pulses: window.pulses }
  })
  assert.deepEqual(check.ready, ['Sama Vritti', 'Ready', 1320])
  assert.deepEqual(check.phase, ['Exhale', '3'])
  assert.deepEqual(check.frozen, ['Paused', '3'])
  assert.deepEqual(check.wave, ['Exhale', '2', true])
  assert.deepEqual(check.pulses, [[28], [22, 60, 22]])
})

test('WebView adapter pauses on focus loss and back, with a single completion after restore', async (t) => {
  const page = await open(t, { android: true })
  const result = await page.evaluate(() => {
    const click = (id) => document.getElementById(id).click()
    click('toggle')
    window.frame(4100)
    window.dispatchEvent(new Event('blur'))
    window.frame(120000)
    const frozen = document.getElementById('phase').textContent
    click('toggle')
    const handled = window.handleBack()
    click('toggle')
    window.frame(75900)
    window.frame(60000)
    return { frozen, handled, pulses: window.pulses, log: JSON.parse(localStorage.getItem('sessions')) }
  })
  assert.equal(result.frozen, 'Paused')
  assert.equal(result.handled, true)
  assert.deepEqual(result.pulses, ['single', 'double'])
  assert.equal(result.log.length, 1)
  assert.equal(result.log[0].length, 80)
  await page.reload()
  await page.locator('[data-tab="practice"]').dispatchEvent('click')
  assert.match(await page.locator('#history').textContent(), /Sama Vritti/)
  await page.evaluate(() => localStorage.clear())
  await page.reload()
  await page.locator('[data-tab="practice"]').dispatchEvent('click')
  assert.match(await page.locator('#history').textContent(), /Complete a practice/)
})

test('a malformed saved history still opens Practice and a new completion can be saved', async (t) => {
  const page = await open(t, { corrupt: true })
  const history = await page.evaluate(() => {
    document.querySelector('[data-tab="practice"]').click()
    document.querySelector('[data-tab="sanctuary"]').click()
    document.getElementById('toggle').click()
    window.frame(80000)
    return JSON.parse(localStorage.getItem('sessions'))
  })
  assert.equal(history.length, 1)
})

test('an external preset cannot start a hold session unattended', async (t) => {
  const page = await open(t, { hash: '#preset=0' })
  assert.equal(await page.locator('#phase').textContent(), 'Ready')
  assert.deepEqual(await page.evaluate(() => window.pulses), [])
})
