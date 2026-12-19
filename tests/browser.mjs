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
    Object.defineProperty(window, 'AudioContext', { value: undefined, writable: true })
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
    click('classicView')
    const ready = [text('name'), text('phase'), document.getElementById('silk').width]
    click('toggle')
    window.frame(13100)
    const phase = [text('phase'), text('number')]
    window.pausePractice()
    window.frame(50000)
    const frozen = [text('phase'), text('number')]
    click('toggle')
    click('waveView')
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

test('Bloom opens, turns and folds to the same ember across view switches and pausing', async (t) => {
  const page = await open(t, { android: true })
  const result = await page.evaluate(() => {
    const click = (id) => document.getElementById(id).click()
    const bloom = document.getElementById('bloom')
    const still = () => bloom.toDataURL()
    const active = () => document.querySelector('#views [aria-pressed=true]').textContent.trim()
    const views = [active()]
    click('toggle')
    const ember = still()
    window.frame(2000)
    const mid = still()
    click('classicView')
    views.push(active())
    window.frame(1000)
    click('waveView')
    views.push(active())
    window.frame(1000)
    click('bloomView')
    const peak = still()
    window.frame(2000)
    const close = still()
    click('toggle')
    window.frame(60000)
    const paused = still() === close
    click('toggle')
    window.frame(2000)
    return {
      views,
      paused,
      distinct: new Set([ember, mid, peak, close]).size,
      loop: still() === ember,
      pulses: window.pulses,
    }
  })
  assert.deepEqual(result, {
    views: ['Bloom', 'Classic', 'Wave'],
    paused: true,
    distinct: 4,
    loop: true,
    pulses: ['single', 'double', 'single'],
  })
})
test('system reduced motion holds Bloom still and uses stepwise progress', async (t) => {
  const page = await open(t)
  await page.emulateMedia({ reducedMotion: 'reduce' })
  const values = await page.evaluate(() => {
    document.getElementById('toggle').click()
    const snapshot = () => document.getElementById('bloom').toDataURL()
    const dial = () => document.getElementById('progress').getAttribute('stroke-dashoffset')
    const start = snapshot()
    window.frame(2010)
    const progress = dial()
    window.frame(600)
    const stepped = dial() === progress
    window.frame(1500)
    return [start === snapshot(), stepped, document.getElementById('phase').textContent]
  })
  assert.deepEqual(values, [true, true, 'Exhale'])
})
test('peak glow fades before the canvas edge and controls fit a small rotated phone', async (t) => {
  const page = await open(t)
  await page.setViewportSize({ width: 568, height: 320 })
  const result = await page.evaluate(() => {
    document.getElementById('toggle').click()
    window.frame(4000)
    const canvas = document.getElementById('bloom')
    const edge = canvas.getContext('2d').getImageData(0, 0, canvas.width, 1).data
    const controls = [...document.querySelectorAll('#views button,.controls button')]
    return [
      Math.max(...edge.filter((_, i) => i % 4 === 3)),
      ...controls
        .filter((el) => {
          const b = el.getBoundingClientRect()
          return b.width < 48 || b.height < 48 || b.right > innerWidth || b.bottom > innerHeight
        })
        .map((el) => el.id),
    ]
  })
  assert.deepEqual(result, [0])
})
test('retired rhythms open a choice, preserving Wave and history until explicit reset', async (t) => {
  const page = await open(t)
  await page.evaluate(() => {
    localStorage.setItem(
      'rhythm',
      JSON.stringify({ id: -1, pattern: [4, 7, 8, 0], mode: 'cycles', target: 4 }),
    )
    localStorage.setItem('preferences', JSON.stringify({ wave: true, volume: 31 }))
    localStorage.setItem('bolt', '[8]')
    localStorage.setItem('unrelated', 'keep')
    localStorage.setItem('sessions', '[{"id":5,"time":1000,"length":64}]')
  })
  await page.reload()
  assert.equal(await page.locator('#sheet').isVisible(), true)
  assert.match(await page.locator('#choices').textContent(), /hold/)
  assert.equal(await page.locator('#choices button').count(), 5)
  assert.equal(await page.locator('#trace').isVisible(), true)
  assert.equal(await page.locator('#volume').inputValue(), '31')
  await page.locator('#choices button').first().dispatchEvent('click')
  assert.deepEqual(await page.evaluate(() => window.pulses), [])
  await page.locator('[data-tab=practice]').dispatchEvent('click')
  assert.match(await page.locator('#history').textContent(), /Box breathing/)
  await page.locator('[data-tab=studio]').dispatchEvent('click')
  assert.equal(await page.locator('#sliders input').count(), 2)
  assert.equal(await page.locator('#assessment,#ramp').count(), 0)
  const data = await page.evaluate(() => {
    const click = (id) => document.getElementById(id).click()
    click('settings')
    click('reset')
    click('confirmReset')
    return [
      localStorage.getItem('sessions'),
      localStorage.getItem('bolt'),
      localStorage.getItem('unrelated'),
      document.querySelector('#views [aria-pressed=true]').id,
    ]
  })
  assert.deepEqual(data, [null, null, 'keep', 'bloomView'])
})
test('every supported shortcut waits for a person, old links offer alternatives', async (t) => {
  const page = await open(t)
  for (const [id, name] of [
    'Sama Vritti',
    'Sama Vritti',
    'Anulom Vilom',
    'Resonance',
    'Sama Vritti',
    'Long exhale',
    'Long exhale',
  ].entries()) {
    await page.goto('https://prana.invalid/index.html?t=' + id + '#preset=' + id)
    assert.equal(await page.locator('#name').textContent(), name)
    assert.equal(await page.locator('#phase').textContent(), 'Ready')
    assert.equal(await page.locator('#sheet').isVisible(), id < 2)
    assert.deepEqual(await page.evaluate(() => window.pulses), [])
  }
})
test('audio and vibration use the same phase after a stall, missed turn during pause and view change', async (t) => {
  const page = await open(t, { android: true })
  const result = await page.evaluate(() => {
    const click = (id) => document.getElementById(id).click()
    const tones = []
    const param = { setValueAtTime() {}, exponentialRampToValueAtTime() {}, setTargetAtTime() {} }
    window.AudioContext = class {
      currentTime = 0
      createGain() {
        return { gain: param, connect: (node) => node }
      }
      createStereoPanner() {
        return { pan: {}, connect: (node) => node }
      }
      createOscillator() {
        return {
          frequency: {},
          connect() {},
          start() {
            tones.push([performance.now(), this.frequency.value])
          },
          stop() {},
        }
      }
    }
    click('toggle')
    window.frame(3990)
    click('waveView')
    window.frame(10)
    click('classicView')
    click('bloomView')
    window.frame(9000)
    // Pause between animation frames, just after the next turn.
    const time = performance.now
    performance.now = () => time() + 3010
    click('toggle')
    performance.now = time
    window.frame(10000)
    click('toggle')
    return {
      pulses: window.pulses,
      tones: tones.filter((_, i) => i % 3 === 0),
      phase: document.getElementById('phase').textContent,
    }
  })
  assert.deepEqual(result, {
    pulses: ['single', 'double', 'double'],
    tones: [
      [0, 392],
      [4000, 294],
      [13000, 294],
    ],
    phase: 'Inhale',
  })
})
test('dim mode keeps pause and end directly operable', async (t) => {
  const page = await open(t)
  const controls = await page.evaluate(() => {
    const find = (id) => document.getElementById(id)
    find('toggle').click()
    find('night').click()
    return ['toggle', 'adjust'].map((id) => {
      const rect = find(id).getBoundingClientRect()
      return document
        .elementFromPoint(rect.x + rect.width / 2, rect.y + rect.height / 2)
        ?.closest('button')?.id
    })
  })
  assert.deepEqual(controls, ['toggle', 'adjust'])
})
test('isolated dropped frames keep full detail, sustained lag reduces work without moving the clock', async (t) => {
  const page = await open(t)
  const result = await page.evaluate(() => {
    const canvas = document.getElementById('bloom')
    const original = canvas.width
    document.getElementById('toggle').click()
    for (let i = 0; i < 18; i++) {
      window.frame(40)
      for (let j = 0; j < 4; j++) window.frame(15)
    }
    const retained = canvas.width === original
    for (let i = 0; i < 20; i++) window.frame(40)
    return [
      retained,
      canvas.width < original,
      document.getElementById('number').textContent,
      window.pulses,
    ]
  })
  assert.deepEqual(result, [true, true, '2', [[28]]])
})
test('a failed Bloom surface keeps the session and switches to Classic', async (t) => {
  const page = await open(t)
  await page.addInitScript(() => {
    const original = HTMLCanvasElement.prototype.getContext
    HTMLCanvasElement.prototype.getContext = function (...args) {
      return this.id === 'bloom' ? null : original.apply(this, args)
    }
  })
  await page.reload()
  assert.equal(await page.locator('#classicView').getAttribute('aria-pressed'), 'true')
  await page.locator('#toggle').dispatchEvent('click')
  await page.evaluate(() => window.frame(4500))
  assert.equal(await page.locator('#phase').textContent(), 'Exhale')
})
test('touch targets, count and long side cues fit small, rotated and tablet screens', async (t) => {
  const page = await open(t)
  for (const [width, height] of [
    [320, 568],
    [568, 320],
    [390, 844],
    [820, 1180],
  ]) {
    await page.setViewportSize({ width, height })
    const defects = await page.evaluate(() => {
      const click = (id) => document.getElementById(id).click()
      const errors = [...document.querySelectorAll('button')]
        .filter(
          (b) =>
            b.offsetWidth &&
            (b.offsetWidth < 48 ||
              b.offsetHeight < 48 ||
              b.getBoundingClientRect().right > innerWidth ||
              b.getBoundingClientRect().bottom > innerHeight),
        )
        .map((b) => b.id)
      click('picker')
      document.querySelectorAll('#choices button')[1].click()
      if (!document.getElementById('sanskrit').checked) click('sanskrit')
      click('toggle')
      window.frame(7999)
      const box = document.getElementById('visual').getBoundingClientRect()
      const label = document.querySelector('.readout').getBoundingClientRect()
      if (label.width > box.height * 0.36 || label.height > box.height * 0.39) errors.push('readout')
      if (document.getElementById('phase').textContent !== 'Rechaka right') errors.push('side')
      click('adjust')
      return errors
    })
    assert.deepEqual(defects, [], width + 'x' + height)
  }
})
