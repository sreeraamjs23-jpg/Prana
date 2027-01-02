import test, { before, after } from 'node:test'
import assert from 'node:assert/strict'
import { existsSync, readdirSync, readFileSync } from 'node:fs'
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
    if (url.origin !== 'https://pranatma.invalid' || !file.startsWith(root + sep) || !existsSync(file)) {
      errors.push(url.href)
      return route.abort()
    }
    return route.fulfill({ path: file })
  })
  await page.addInitScript(({ denyStorage, android, corrupt, fresh, splash, legacy }) => {
    if (legacy) {
      delete Object.hasOwn
      delete Element.prototype.replaceChildren
    }
    if (!splash) new MutationObserver(() => document.querySelector('#arrival[open]')?.close())
      .observe(document, {childList: true, subtree: true})
    if (denyStorage)
      Object.defineProperty(window, 'localStorage', {
        get() {
          throw new Error('denied')
        },
      })
    if (!fresh && !denyStorage && !localStorage.getItem('path'))
      localStorage.setItem('path', JSON.stringify({ version: 1, paced: true, character: "spark" }))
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
  await page.goto('https://pranatma.invalid/index.html' + (options.hash || (options.fresh ? '' : '#studio')))
  return page
}

test('Bloom starts offline, skips stale cues and resumes mid-phase without repeating a pulse', async (t) => {
  const page = await open(t, { denyStorage: true })
  await page.evaluate(() => {
    const click = id => document.getElementById(id).click()
    click('browse')
    document.querySelector('[data-character]').click()
    click('keepCharacter')
    document.querySelector('[data-tab=sanctuary]').click()
    window.pulses = []
  })
  const check = await page.evaluate(() => {
    const click = (id) => document.getElementById(id).click()
    const text = (id) => document.getElementById(id).textContent
    const ready = [text('name'), text('phase'), document.getElementById('silk').dataset.drawn]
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
  assert.deepEqual(check.ready, ['Sama Vṛtti', 'Ready', undefined])
  assert.deepEqual(check.phase, ['Exhale', '3'])
  assert.deepEqual(check.frozen, ['Paused', '3'])
  assert.deepEqual(check.wave, ['Exhale', '2', true])
  assert.deepEqual(check.pulses, [[45, 90, 60, 90, 80], [80, 90, 60, 90, 45], 0])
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
  assert.deepEqual(result.pulses, ['inhale:spark', 'exhale:spark', 'stop', 'complete'])
  assert.equal(result.log.length, 1)
  assert.equal(result.log[0].length, 80)
  await page.reload()
  await page.locator('[data-tab="practice"]').dispatchEvent('click')
  assert.match(await page.locator('#history').textContent(), /Sama Vṛtti/)
  await page.evaluate(() => localStorage.clear())
  await page.reload()
  await page.locator('[data-tab="practice"]').dispatchEvent('click')
  assert.match(await page.locator('#history').textContent(), /quiet moments will gather/)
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
    click('waveView')
    views.push(active())
    window.frame(1000)
    click('bloomView')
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
    views: ['Bloom', 'Wave', 'Bloom'],
    paused: true,
    distinct: 4,
    loop: true,
    pulses: ['inhale:spark', 'exhale:spark', 'stop', 'inhale:spark'],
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
    const controls = [...document.querySelectorAll('#hideCount,.controls button')]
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
      JSON.stringify({ id: -1, pattern: [4, 7, 8, 0], mode: 'cycles', target: 4, ramp: true }),
    )
    localStorage.setItem('preferences', JSON.stringify({ wave: true, volume: 31 }))
    localStorage.setItem('bolt', '[8]')
    localStorage.setItem('unrelated', 'keep')
    localStorage.setItem('sessions', '[{"id":5,"time":1000,"length":64}]')
  })
  await page.reload()
  assert.equal(await page.locator('#sheet').isVisible(), true)
  assert.match(await page.locator('#choices').textContent(), /hold/)
  assert.equal(await page.locator('#choices button').count(), 15)
  assert.equal(await page.locator('#trace').isVisible(), true)
  assert.equal(await page.locator('#volume').inputValue(), '31')
  await page.locator('#choices button').first().dispatchEvent('click')
  assert.deepEqual(await page.evaluate(() => window.pulses), [])
  await page.locator('[data-tab=practice]').dispatchEvent('click')
  assert.match(await page.locator('#history').textContent(), /Box breathing/)
  await page.locator('#adjust').dispatchEvent('click')
  assert.equal(await page.locator('#sliders input').count(), 4)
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
    'Sama Vṛtti',
    'Sama Vṛtti',
    'Anulom Vilom',
    'Resonance',
    'Sama Vṛtti',
    'Long exhale',
    'Sama Vṛtti · Box Breath',
    'Sama Vṛtti · Box Breath',
  ].entries()) {
    await page.goto('https://pranatma.invalid/index.html?t=' + id + '#preset=' + id)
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
      tones: tones.filter((_, i) => i % 4 === 0).map(([at, hz]) => [at, Math.round(hz * 100) / 100]),
      phase: document.getElementById('phase').textContent,
    }
  })
  assert.deepEqual(result, {
    pulses: ['inhale:spark', 'exhale:spark', 'exhale:spark', 'stop'],
    tones: [
      [0, 440.49],
      [4000, 293.66],
      [13000, 293.66],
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
  await page.addInitScript(() => {
    Object.defineProperty(navigator, "hardwareConcurrency", {value: 8})
    Object.defineProperty(navigator, "deviceMemory", {value: 8})
  })
  await page.reload()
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
  assert.deepEqual(result, [true, true, '2', [[45, 90, 60, 90, 80]]])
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
  assert.ok(await page.locator('#silk').isVisible())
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
      click('readyTechnique')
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

test('discovery matches two breaths by hand or tap, asks again after a slip and keeps only the counts', async (t) => {
  const p = await open(t, { fresh: true, android: true })
  const result = await p.evaluate(() => {
    const click = (id) => document.getElementById(id).click()
    const report = () => document.getElementById('emberReport').textContent
    click('browse')
    document.querySelector('[data-character]').click()
    click('matchBreath')
    const first = report()
    for (const ms of [60, 60, 60]) { click('mark'); window.frame(ms) }
    click('mark')
    const slip = report()
    click('mark')
    window.frame(1500)
    window.pausePractice()
    const cancelled = report()
    const ember = document.getElementById('ember')
    ember.setPointerCapture = () => {}
    const touch = (type) => ember.dispatchEvent(new PointerEvent(type, { isPrimary: true, button: 0, pointerId: 1 }))
    for (const [type, ms] of [['pointerdown', 1700], ['pointerup', 3300], ['pointerdown', 1700]]) { touch(type); window.frame(ms) }
    touch('pointerup')
    const card = document.getElementById('discovery').textContent
    click('trial')
    window.frame(0)
    const count = document.getElementById('number').textContent
    window.frame(18000)
    return [first, slip, cancelled, card, count, document.getElementById('discovery').open, JSON.stringify(localStorage)]
  })
  assert.equal(result[0], 'Hold as you breathe in')
  assert.match(result[1], /very quick/)
  assert.equal(result[2], result[0])
  assert.match(result[3], /2s in · 3.5s out · 16.5 sec/)
  assert.match(result[3], /Grows to 3 · 6 in a week/)
  assert.deepEqual(result.slice(4, 6), ['2', true])
  assert.match(result[6], /"start\\":\[2,3.5\]/)
  assert.doesNotMatch(result[6], /1700|3300|1\.7|answers|stressed/)
})
test('welcome guides open their own character, and the choices read as plain sentences', async (t) => {
  const p = await open(t, { fresh: true })
  const r = await p.evaluate(() => {
    const all = (s) => [...document.querySelectorAll(s)]
    const guides = all('.ring button').map((b) => b.getAttribute('aria-label'))
    document.getElementById('find').click()
    const words = all('.answer-list span').map((e) => e.textContent)
    document.querySelector('[data-answer="2"]').click()
    document.querySelector('[data-goal="0"]').click()
    window.frame(0)
    window.frame(700)
    const reason = document.querySelector('.invitation p').textContent
    document.getElementById('backStep').click()
    document.getElementById('backStep').click()
    all('.ring button')[3].click()
    return [guides.length, guides[0], words, reason, document.getElementById('journeyTitle').textContent, localStorage.hasSelectedCharacter]
  })
  assert.deepEqual(r.slice(0, 2), [6, 'Agni. Relax before sleep'])
  assert.deepEqual(r[2], ['I feel stressed', 'I feel tired', 'My mind won’t stop', 'Everything feels heavy', 'Relax before sleep', 'Feel fresh', 'Focus better', 'Feel calm', 'Feel strong and steady', 'Make breathing a habit'])
  assert.match(r[3], /^Your mind won’t stop, and you want to relax before sleep\./)
  assert.deepEqual(r.slice(4), ['Śānti', undefined])
})
test('the home screen card hears about a character, a day and a theme, never a name, note or feeling', async (t) => {
  const p = await open(t, { fresh: true })
  const r = await p.evaluate(() => {
    const click = (id) => document.getElementById(id).click()
    const cards = []
    window.Android = { updateWidgetState: (...card) => cards.push(card), pulse() {} }
    click('browse')
    document.querySelector('[data-character="0"]').click()
    click('keepCharacter')
    click('planDay')
    window.frame(0)
    window.frame(400000)
    click('done')
    document.querySelector('[data-feel=Calmer]')?.click()
    const theme = document.getElementById('theme')
    theme.value = 'dark'
    theme.dispatchEvent(new Event('input', { bubbles: true }))
    const before = cards.length
    window.openSection('path')
    const same = cards.length === before
    click('settings')
    click('reset')
    click('confirmReset')
    return [cards, same]
  })
  const [cards, same] = r
  assert.deepEqual(cards[0].slice(0, 1).concat(cards[0].slice(2)), ['Agni', 1, 21, 1, 0, '#80cfff', 0])
  assert.ok(cards.some((c) => c[0] === 'Agni' && c[5] === 1), 'an active day arrives after a practice')
  assert.ok(cards.some((c) => c[7] === 2), 'the theme arrives')
  assert.deepEqual(cards.at(-1).slice(0, 7), ['', '', 1, 21, 1, 0, '#ffbf68'])
  assert.equal(same, true)
  assert.doesNotMatch(JSON.stringify(cards), /Calmer|feel/i)
  for (const c of cards) assert.match(c[1], /^[\p{L}\p{M}\p{N} ,.’'·-]{0,48}$/u)
})
test('discovery lets someone skip straight to breathing without a profile', async (t) => {
  const p = await open(t, { fresh: true })
  const result = await p.evaluate(() => {
    const click = (id) => document.getElementById(id).click()
    const trust = document.querySelector('.trust').textContent
    click('breatheNow')
    window.frame(0)
    const first = document.getElementById('phase').textContent
    window.frame(60000)
    click('done')
    return [trust, first, document.getElementById('discovery').open, JSON.parse(localStorage.path).character,
      JSON.parse(localStorage.sessions).length, document.querySelectorAll('#today .begin').length]
  })
  assert.match(result[0], /No account.*Stop anytime/)
  assert.deepEqual(result.slice(1), ['Inhale', false, null, 1, 1])
})
test('discovery enforces confirmation on deep links, Back and reload, including direct picks',async t => {
  const p = await open(t,{fresh:true,hash:'#explore'})
  const state = await p.evaluate(() => {
    const click = id => document.getElementById(id).click()
    window.handleBack()
    window.openPreset(2)
    const gate = document.getElementById('discovery').open
    click('browse')
    const cards = document.querySelectorAll('[data-character]')
    cards[4].click()
    click('changeComfort')
    document.querySelector('[data-pace="1"]').click()
    const name = document.getElementById('journeyTitle').textContent
    return [gate,cards.length,name,localStorage.getItem('path')]
  })
  assert.deepEqual(state,[true,6,'Dhairya',null])
  await p.reload()
  assert.ok(await p.locator('#find').isVisible())
})
test('the opening lasts a few seconds, flows into the page, and any touch ends it at once',async t => {
  const p=await open(t,{fresh:true,splash:true,android:true})
  const state=await p.evaluate(()=>{
    const scene=document.getElementById('arrival')
    const name=scene.querySelector('strong').getAttribute('aria-label')
    scene.dispatchEvent(new PointerEvent('pointerdown',{isPrimary:true}))
    return [name,!!document.getElementById('arrival'),window.pulses.length,document.getElementById('discovery').open]
  })
  assert.deepEqual(state,['Prāṇātma',false,1,true])
  await p.reload()
  // The launch picture lifts, the clock starts, and two seconds later it is still there.
  await p.evaluate(()=>window.unveil())
  await p.waitForTimeout(2000)
  assert.equal(await p.locator('#arrival').count(),1)
  await p.waitForSelector('#arrival.leaving',{timeout:3000})
  await p.waitForSelector('#arrival',{state:'detached',timeout:3000})
  assert.equal(await p.evaluate(()=>document.body.classList.contains('opening')),false)
})
test('discovery gives a reason, three real cycles, a single Spark and one check-in', async (t) => {
  const p = await open(t, { fresh: true })
  const result = await p.evaluate(() => {
    const click = (id) => document.getElementById(id).click()
    const text = (id) => document.getElementById(id).textContent
    click('find')
    document.querySelector('[data-answer="1"]').click()
    document.querySelector('[data-goal="0"]').click()
    window.frame(700)
    const card = text('discovery')
    click('trial')
    const steps = []
    for (const delay of [0, 3000, 6000, 3000, 6000, 3000, 5999]) {
      window.frame(delay)
      steps.push([text('phase'), text('number')])
    }
    const before = JSON.parse(localStorage.path).spark
    window.frame(1)
    window.frame(10000)
    const done = text('discovery')
    document.querySelector('[data-feel]').click()
    click('keepPace')
    return {
      card,
      steps,
      before,
      done,
      path: JSON.parse(localStorage.path),
      history: JSON.parse(localStorage.sessions),
    }
  })
  assert.match(result.card, /Agni/)
  assert.match(result.card, /You feel tired, and you want to relax before sleep/)
  assert.match(result.card, /Sit tall/)
  assert.match(result.card, /27 sec/)
  assert.deepEqual(result.steps, [
    ['Inhale', '3'],
    ['Exhale', '6'],
    ['Inhale', '3'],
    ['Exhale', '6'],
    ['Inhale', '3'],
    ['Exhale', '6'],
    ['Exhale', '1'],
  ])
  assert.equal(result.before, null)
  assert.match(result.done, /Spark/)
  assert.equal(result.history[0].feeling, 'Calmer')
  assert.ok(result.path.spark)
  assert.equal(result.path.minutes, 1)
  assert.deepEqual(result.path.lessons, [], 'three breaths light the Spark, and day 1 stays ahead')
  assert.equal(result.history.length, 1)
  assert.equal(result.history[0].length, 27)
  assert.equal(result.history[0].character, 'spark')
  await p.reload()
  assert.equal(await p.locator('#discovery').isVisible(), false)
  await p.locator('#identity').dispatchEvent('click')
  await p.locator('#profileCharacter').dispatchEvent('click')
  assert.equal(await p.locator('#journeyTitle').textContent(), 'Agni')
})
test('discovery own pace ignores the timer and never grants credit for stopping early', async (t) => {
  const p = await open(t, { fresh: true })
  const result = await p.evaluate(() => {
    const click = (id) => document.getElementById(id).click()
    click('browse')
    document.querySelector('[data-character]').click()
    click('changeComfort')
    document.querySelector('[data-pace="1"]').click()
    window.pulses = []
    click('trial')
    const phase = document.getElementById('phase').textContent
    window.frame(100000)
    const empty = localStorage.getItem('sessions')
    click('adjust')
    const spark = JSON.parse(localStorage.path).spark
    click('trial')
    window.frame(20000)
    click('completeFree')
    click('easier')
    return [phase, empty, spark, JSON.parse(localStorage.path), window.pulses]
  })
  assert.equal(result[0], 'Breathe')
  assert.deepEqual(result.slice(1, 3), [null, null])
  assert.ok(result[3].spark)
  assert.equal(result[3].paced, false)
  assert.deepEqual(result[4], [])
})
test('discovery quiet practice suppresses sound and humming across settings and shortcuts', async (t) => {
  const p = await open(t, { fresh: true })
  const result = await p.evaluate(() => {
    const click = (id) => document.getElementById(id).click()
    click('find')
    document.querySelector('[data-answer="3"]').click()
    document.querySelector('[data-goal="3"]').click()
    window.frame(700)
    click('changeComfort')
    click('quietChoice')
    document.querySelector('[data-pace]').click()
    click('keepCharacter')
    click('picker')
    document.querySelectorAll('#choices .preset')[2].click()
    click('toggle')
    window.frame(4100)
    return [
      document.getElementById('phase').textContent,
      document.getElementById('message').textContent,
      document.getElementById('audio').disabled,
    ]
  })
  assert.deepEqual(result, ['Exhale', '', true])
  await p.reload()
  assert.equal(await p.locator('#quiet').isChecked(), true)
})
test('discovery offers a real Back action and restores the manual choice after a comfort edit', async t=>{
  const p=await open(t,{fresh:true})
  const state=await p.evaluate(()=>{
    const click=id=>document.getElementById(id).click()
    click('find')
    document.querySelector('[data-answer]').click()
    const focus=document.activeElement.id
    const chosen=document.querySelector('[data-answer]').getAttribute('aria-pressed')
    click('backStep')
    click('browse')
    document.querySelector('[data-character="3"]').click()
    click('changeComfort')
    click('backStep')
    const title=document.getElementById('journeyTitle').textContent
    click('keepCharacter')
    return [focus,chosen,title,JSON.parse(localStorage.path).character]
  })
  assert.deepEqual(state,['journeyTitle','true','Śānti','sentinel'])
})
test('discovery character collection link works for returning users without changing a profile', async (t) => {
  const p = await open(t, { hash: '#characters' })
  assert.equal(await p.locator('#discovery').isVisible(), true)
  assert.equal(await p.locator('[data-character]').count(), 6)
  await p.locator('#closeDiscovery').dispatchEvent('click')
  assert.equal(await p.evaluate(() => JSON.parse(localStorage.path).paced), true)
})
test('discovery every intention reaches its own three-breath duration without changing Studio', async (t) => {
  const p = await open(t, { fresh: true })
  const checks = await p.evaluate(() => {
    const click = (id) => document.getElementById(id).click()
    const results = []
    const rhythm = localStorage.rhythm
    for (let i = 0; i < 6; i++) {
      if (i) {
        click('identity')
        click('profileCharacter')
        click('another')
        click('retake')
      }
      click('find')
      document.querySelectorAll('[data-answer]')[i === 5 ? 3 : 0].click()
      document.querySelectorAll('[data-goal]')[i].click()
      window.frame(700)
      click('trial')
      window.frame([27000, 24000, 27000, 30000, 33000, 36000][i] - 1)
      if (document.getElementById('discovery').open) throw Error('trial ended early')
      window.frame(1)
      results.push([JSON.parse(localStorage.sessions)[0].character, localStorage.rhythm === rhythm])
      click('keepPace')
    }
    return results
  })
  assert.deepEqual(
    checks,
    ['spark', 'giant', 'alchemist', 'sentinel', 'architect', 'vessel'].map((id) => [id, true]),
  )
})
test('discovery honours dawn and reduced motion, restores keyboard access and never stores quiz answers', async (t) => {
  const p = await open(t, { fresh: true })
  await p.emulateMedia({ reducedMotion: 'reduce' })
  await p.locator('#find').press('Enter')
  await p.keyboard.press('Escape')
  assert.equal(await p.locator('#ember').isVisible(), true)
  const state = await p.evaluate(() => {
    const click = (id) => document.getElementById(id).click()
    const choose = (value) => { const el = document.getElementById('theme'); el.value = value; el.dispatchEvent(new Event('input')) }
    click('browse')
    document.querySelector('[data-character]').click()
    click('keepCharacter')
    click('settings')
    choose('light')
    click('dismiss')
    click('identity')
    click('profileCharacter')
    click('another')
    document.querySelector('[data-character]').click()
    const scene = document.getElementById('discovery')
    const style = getComputedStyle(scene, ':before').backgroundImage
    const motion = getComputedStyle(scene.querySelector('.portrait-block img')).animationName
    click('keepCharacter')
    click('settings')
    click('reset')
    click('confirmReset')
    return [style, motion, localStorage.getItem('path')]
  })
  assert.match(state[0], /dawn.webp/)
  assert.deepEqual(state.slice(1), ['none', null])
})
const ago = (n) => new Date(Date.now() - n * 864e5).toLocaleDateString('en-CA')
async function returning(t, progress = {}, phone, hash) {
  const p = await open(t, { fresh: true })
  await p.evaluate((saved) => localStorage.setItem('path', JSON.stringify(saved)), {
    version: 1,
    character: 'spark',
    minutes: 5,
    anchor: 'evening',
    spark: '2025-01-01',
    paced: true,
    ...progress,
  })
  if (phone) await p.addInitScript(phone)
  if (hash) await p.evaluate((h) => { location.hash = h }, hash)
  await p.reload()
  return p
}
test('path home migrates Spark, pauses and resumes a shortened lesson and protects against duplicate credit', async (t) => {
  const p = await returning(t)
  assert.equal(await p.locator('#practice').isVisible(), true)
  assert.match(await p.locator('#today').textContent(), /Day 2/)
  const r = await p.evaluate(() => {
    const click = (id) => document.getElementById(id).click()
    const text = (id) => document.getElementById(id).textContent
    const before = localStorage.rhythm
    click('planOptions')
    click('minute1')
    click('beginPlan')
    const start = text('phase')
    window.frame(5000)
    const counted = text('phase')
    window.pausePractice()
    window.frame(60000)
    click('toggle')
    window.frame(55000)
    window.frame(60000)
    const receipt = text('details')
    click('done')
    const home = text('today')
    click('planOptions')
    click('minute1')
    click('beginPlan')
    window.frame(60000)
    return [start, counted, receipt, home, JSON.parse(localStorage.path), localStorage.rhythm === before]
  })
  assert.equal(r[0], 'Settle')
  assert.equal(r[1], 'Inhale')
  assert.match(r[2], /Day 2/)
  assert.match(r[3], /Day 2/)
  assert.equal(r[4].lessons.length, 2)
  assert.equal(r[4].active.length, 2)
  assert.equal(r[5], true)
})
test('explore opens after discovery, no hidden content, own pace and quiet time count only toward continuity', async (t) => {
  const p = await open(t, { fresh: true })
  await p.evaluate(()=>{
    const click=id=>document.getElementById(id).click()
    click('browse')
    document.querySelector('[data-character]').click()
    click('changeComfort')
    document.querySelector('[data-pace="1"]').click()
    click('keepCharacter')
    document.querySelector('[data-tab=explore]').click()
    window.pulses = []
  })
  assert.equal(await p.locator('#explore').isVisible(), true)
  assert.equal(await p.locator('[data-entry]').count(), 22)
  const r = await p.evaluate(() => {
    const click = (id) => document.getElementById(id).click()
    document.querySelector('[data-entry=minute]').click()
    click('beginPlan')
    window.frame(60000)
    click('done')
    document.querySelector('[data-entry=lights-low]').click()
    click('beginPlan')
    const dim = !document.getElementById('dim').hidden
    window.frame(240000)
    return [dim, window.pulses, JSON.parse(localStorage.path)]
  })
  // The uncounted minute ends with one touch. Lights low stays silent.
  assert.deepEqual(r.slice(0, 2), [true, [[60, 130, 80]]])
  assert.equal(r[2].active.length, 1)
  assert.equal(r[2].lessons.length, 0)
})
test('path alternatives, switching to own pace and ending early leave no completion', async (t) => {
  const p = await returning(t, {
    version: 2,
    lessons: Array.from({ length: 8 }, (_, i) => '2025-01-0' + (i + 1)),
  })
  const result = await p.evaluate(() => {
    const click = (id) => document.getElementById(id).click()
    click('planOptions')
    click('variation')
    const settle = document.getElementById('settle')
    settle.value = 0
    settle.dispatchEvent(new Event('input'))
    click('beginPlan')
    const first = document.getElementById('phase').textContent
    window.frame(4000)
    const second = document.getElementById('phase').textContent
    click('letGo')
    window.frame(9000)
    const relaxed = document.getElementById('phase').textContent
    click('adjust')
    return [
      first,
      second,
      relaxed,
      JSON.parse(localStorage.path).lessons.length,
      localStorage.getItem('sessions'),
    ]
  })
  assert.deepEqual(result, ['Inhale left', 'Exhale right', 'Breathe', 8, null])
})
test('path stages and finished constellation support a deliberate repeat without erasing practice days', async (t) => {
  const p = await returning(t, {
    version: 2,
    lessons: Array.from({ length: 21 }, (_, i) => '2025-01-' + String(i + 1).padStart(2, '0')),
  })
  assert.match(await p.locator('#today').textContent(), /Constellation/)
  await p.evaluate(() => {
    document.getElementById('nextPath').click()
    document.querySelector('[data-way="first"]').click()
    document.getElementById('walk').click()
  })
  const state = await p.evaluate(() => JSON.parse(localStorage.path))
  assert.equal(state.lessons.length, 0)
  assert.equal(state.active.length, 21)
})
test('explore practice links require a deliberate start, including when storage is unavailable', async (t) => {
  const p = await open(t, { fresh: true, denyStorage: true, hash: '#practice=quiet-noise' })
  await p.evaluate(()=>{
    const click=id=>document.getElementById(id).click()
    click('browse')
    document.querySelector('[data-character]').click()
    click('keepCharacter')
    window.pulses=[]
    window.dispatchEvent(new Event('hashchange'))
  })
  assert.equal(await p.locator('#sheetTitle').textContent(), 'Quiet the Noise')
  assert.deepEqual(await p.evaluate(() => window.pulses), [])
  await p.evaluate(() => {
    document.getElementById('beginPlan').click()
    window.frame(120000)
    document.getElementById('done').click()
    document.querySelector('[data-tab=practice]').click()
  })
  assert.match(await p.locator('#history').textContent(), /Quiet the Noise/)
})
test('path and library fit small screens with reachable controls and no horizontal overflow', async (t) => {
  const p = await returning(t)
  for (const [width, height] of [
    [320, 568],
    [390, 844],
    [568, 320],
    [1280, 800],
  ]) {
    await p.setViewportSize({ width, height })
    const result = await p.evaluate(() => {
      const problems = []
      const check = (id) => {
        const view = document.getElementById(id)
        if (view.scrollWidth > view.clientWidth) problems.push(id + ' overflow')
        for (const b of view.querySelectorAll('button')) {
          if (b.offsetHeight && (b.offsetHeight < 48 || b.offsetWidth < 48))
            problems.push(b.id || b.textContent)
        }
      }
      document.querySelector('[data-tab=practice]').click()
      check('practice')
      if (
        document.getElementById('allPractices').getBoundingClientRect().bottom >
        document.getElementById('practice').getBoundingClientRect().bottom + 1
      )
        problems.push('Explore below fold')
      document.getElementById('allPractices').click()
      check('explore')
      return problems
    })
    assert.deepEqual(result, [], width + 'px ' + result.join(','))
  }
})
test('path invitation is local, anonymous and previewed before any export', async (t) => {
  const p = await returning(t)
  const before = await p.evaluate(() => {
    window.shares = []
    Object.defineProperty(navigator, 'canShare', {value: ({files})=>files[0].type==='image/png'})
    Object.defineProperty(navigator, 'share', {
      value: async (payload) => window.shares.push([payload.text, payload.url, payload.files[0].type]),
    })
    const click = (id) => document.getElementById(id).click()
    click('planOptions')
    click('minute1')
    click('beginPlan')
    window.frame(60000)
    document.querySelector('#details [data-share]').click()
    return window.shares
  })
  assert.deepEqual(before, [])
  await p.waitForFunction(() => window.shares.length, null, { polling: 50, timeout: 5000 })
  const [[text, url, type]] = await p.evaluate(() => window.shares)
  assert.equal(text, 'I paused for 1 minute with Prāṇātma. Join me for a quiet breath.')
  assert.deepEqual([url, type], ['https://pranatma.com/', 'image/png'])
  assert.equal(await p.locator('#done').isVisible(), true)
  await p.evaluate(() => document.querySelector('#details [data-style]').click())
  await p.waitForFunction(() => document.querySelector('#postcard')?.naturalWidth > 0, null, { polling: 50, timeout: 5000 })
  const looks = await p.evaluate(async () => {
    const img = document.getElementById('postcard'), dusk = img.src
    document.querySelector('[data-look=dawn]').click()
    while (img.src === dusk) await new Promise((r) => setTimeout(r, 30))
    return [img.naturalWidth, img.naturalHeight, dusk.startsWith('data:image/png;base64,iVBORw0KGgo'), dusk.length < 6e6, img.src.length < 6e6, JSON.parse(localStorage.preferences).card, img.alt]
  })
  assert.deepEqual(looks.slice(0, 6), [1080, 1920, true, true, true, 'dawn'])
  assert.match(looks[6], /I paused for 1 minute/)
})
test('explore gives a local privacy explanation and technique precautions before starting', async (t) => {
  const p = await open(t, { hash: '#explore' })
  await p.evaluate(() => document.getElementById('readPrivacy').click())
  assert.match(await p.locator('#details').textContent(), /no automatic expiry/)
  assert.match(await p.locator('#details').textContent(), /Reset local data/)
  await p.evaluate(() => {
    document.getElementById('dismiss').click()
    document.querySelector('[data-entry=quiet-noise]').click()
  })
  assert.match(await p.locator('#details').textContent(), /ear infection/)
})
test('path saves ritual and progress across a character change, repeated trial and reset', async (t) => {
  const p = await returning(t)
  const r = await p.evaluate(() => {
    const click = (id) => document.getElementById(id).click()
    click('schedule')
    document.querySelector('[data-time="12"]').click()
    document.querySelector('[data-anchor="Morning"]').click()
    click('saveRitual')
    click('changeDirection')
    document.querySelector('[data-character="1"]').click()
    click('trial')
    window.frame(25000)
    const result = [
      JSON.parse(localStorage.path),
      document.querySelector('#journeyBody .kicker').textContent,
    ]
    click('keepPace')
    click('settings')
    click('reset')
    click('confirmReset')
    return [...result, localStorage.getItem('path'), localStorage.getItem('sessions')]
  })
  assert.deepEqual(
    [r[0].character, r[0].anchor, r[0].minutes, r[0].lessons.length],
    ['giant', 'morning', 12, 1],
  )
  assert.doesNotMatch(r[1], /Day 1/)
  assert.deepEqual(r.slice(2), [null, null])
})
test('explore links from Studio and quiet humming alternative', async (t) => {
  const p = await open(t)
  await p.evaluate(() => {
    location.hash = '#explore'
  })
  await p.waitForFunction(() => !document.getElementById('explore').hidden, null, {
    polling: 50,
    timeout: 1200,
  })
  const text = await p.evaluate(() => {
    const click = (id) => document.getElementById(id).click()
    click('settings')
    click('quiet')
    click('dismiss')
    document.querySelector('[data-entry=bhramari]').click()
    return document.getElementById('details').textContent
  })
  assert.match(text, /Quiet practice/)
  assert.doesNotMatch(text, /hum gently/)
})

test('pages keep today, one week, history and guide separate and support Back', async (t) => {
  const p = await returning(t)
  const r = await p.evaluate(() => {
    const el = (id) => document.getElementById(id)
    const visible = (id) => !!el(id)?.getClientRects().length
    const click = (id) => el(id).click()
    const out = [visible('today'), visible('calendar'), visible('history'), visible('guidePage')]
    click('showMap')
    out.push(visible('today'), visible('calendar'), document.querySelectorAll('.week').length)
    document.querySelector('[data-day="9"]').click()
    out.push(el('sheetTitle').textContent === 'Try another way')
    click('dismiss')
    window.handleBack()
    out.push(visible('today'))
    click('showHistory')
    out.push(visible('history'), visible('calendar'), visible('story'))
    click('showToday')
    click('allPractices')
    const count = () => document.querySelectorAll('[data-entry]').length
    out.push(
      count(),
      Array.from(document.querySelectorAll('[data-entry]')).filter((b) => b.offsetWidth).length,
    )
    click('showTechniques')
    out.push(visible('minuteCard'), !!document.querySelector('[data-entry=bhramari]').offsetWidth)
    click('guides')
    out.push(visible('guidePage'))
    window.handleBack()
    out.push(visible('explore'), visible('minuteCard'))
    return out
  })
  assert.deepEqual(r, [
    true,
    false,
    false,
    false,
    false,
    true,
    3,
    true,
    true,
    true,
    false,
    true,
    22,
    16,
    false,
    true,
    true,
    true,
    false,
  ])
})
test('pages split comfort, sound, display, and rhythm choices without losing settings', async (t) => {
  const p = await returning(t)
  const r = await p.evaluate(() => {
    const el = (id) => document.getElementById(id)
    const visible = (id) => !!el(id)?.getClientRects().length
    const click = (id) => el(id).click()
    click('settings')
    const out = [visible('quiet'), visible('volume'), visible('theme')]
    click('soundPage')
    out.push(visible('volume'), visible('quiet'))
    click('displayPage')
    el('theme').value = 'light'
    el('theme').dispatchEvent(new Event('input'))
    out.push(visible('theme'), visible('volume'))
    click('dismiss')
    click('allPractices')
    click('tuneNow')
    out.push(visible('sliders'), visible('presets'))
    click('pickRhythm')
    out.push(visible('presets'))
    document.querySelector('#presets button').click()
    out.push(el('sheet').open, visible('sliders'))
    window.handleBack()
    out.push(visible('explore'))
    return out
  })
  assert.deepEqual(r, [
    true,
    false,
    false,
    true,
    false,
    true,
    false,
    true,
    false,
    true,
    false,
    true,
    true,
  ])
})
async function finger(p, selector, dx, dy, cancel = false) {
  const box = await p.locator(selector).first().boundingBox()
  assert.ok(box, selector)
  const cdp = await p.context().newCDPSession(p)
  try {
    const x = box.x + box.width / 2,
      y = box.y + box.height / 2
    for (let i = 0; i <= 6; i++)
      await cdp.send('Input.dispatchTouchEvent', {
        type: i ? 'touchMove' : 'touchStart',
        touchPoints: [{ x: x + (i * dx) / 6, y: y + (i * dy) / 6 }],
      })
    await cdp.send('Input.dispatchTouchEvent', {
      type: cancel ? 'touchCancel' : 'touchEnd',
      touchPoints: [],
    })
  } finally {
    await cdp.detach()
  }
}
test('gestures swipe between pages, ignore cancellations, keep clicks and dismiss the sheet by its handle', async (t) => {
  const p = await returning(t)
  await finger(p, '.jewel', -120, 3, true)
  assert.ok(await p.locator('#today').isVisible())
  await finger(p, '.jewel', -120, 3)
  assert.ok(await p.locator('#calendar').isVisible())
  await finger(p, '[data-day="4"]', 110, 4)
  assert.ok(await p.locator('#today').isVisible())
  assert.equal(await p.locator('#sheet').isVisible(), false)
  await p.locator('#allPractices').dispatchEvent('click')
  await finger(p, '[data-entry=bhramari]', -102, 1)
  assert.ok(await p.locator('#moments').isVisible())
  await finger(p, '#minuteCard', 102, 1)
  assert.ok(await p.locator('#techniques').isVisible())
  assert.equal(await p.locator('#sheet').isVisible(), false)
  await p.locator('[data-entry=bhramari]').dispatchEvent('click')
  await finger(p, '#sheetTitle', 0, 36)
  assert.ok(await p.locator('#sheet').isVisible())
  await finger(p, '#sheetTitle', 0, 113)
  assert.equal(await p.locator('#sheet').isVisible(), false)
  assert.ok(await p.locator('#techniques').isVisible())
})
test('gestures on a running guide change view without pausing or changing volume and a tap pauses immediately', async (t) => {
  const p = await open(t)
  await p.evaluate(() => {
    document.getElementById('toggle').click()
    window.frame(1000)
  })
  const volume = await p.locator('#volume').inputValue()
  await finger(p, '#visual', -108, 24)
  assert.equal(await p.locator('#waveView').getAttribute('aria-pressed'), 'true')
  assert.equal(await p.locator('#volume').inputValue(), volume)
  assert.equal(await p.locator('#phase').textContent(), 'Inhale')
  await finger(p, '#visual', 0, -42, true)
  assert.equal(await p.locator('#volume').inputValue(), volume)
  await finger(p, '#visual', 0, 0)
  assert.equal(await p.locator('#phase').textContent(), 'Paused')
  await p.evaluate(() => window.frame(5000))
  assert.equal(await p.locator('#number').textContent(), '3')
})
test('interruptions from widgets and repeated Back preserve paused practice until explicitly ended', async (t) => {
  const p = await open(t, { android: true })
  const state = await p.evaluate(() => {
    const el = (id) => document.getElementById(id)
    el('toggle').click()
    window.frame(1500)
    window.openPreset('3')
    const running = el('phase').textContent
    window.openPreset(3)
    const paused = el('phase').textContent
    window.handleBack()
    const confirm = el('sheet').open
    window.handleBack()
    el('toggle').click()
    window.frame(2499)
    const restored = el('number').textContent
    el('adjust').click()
    window.openPreset(3)
    const next = el('name').textContent
    window.openPreset(0)
    return [running, paused, confirm, restored, next, el('sheet').open, localStorage.getItem('sessions')]
  })
  assert.deepEqual(state, ['Inhale', 'Paused', true, '1', 'Resonance', true, null])
})
test('compact session plans keep safety visible and all Today buttons clear of navigation', async (t) => {
  const p = await returning(t)
  for (const [width, height] of [
    [320, 568],
    [568, 320],
    [390, 844],
    [432, 768],
    [360, 640],
    [412, 915],
  ]) {
    await p.setViewportSize({ width, height })
    const result = await p.evaluate(() => {
      const el = (id) => document.getElementById(id)
      const visible = Array.from(el('today').querySelectorAll('button')).every(
        (b) => b.getBoundingClientRect().bottom <= Math.min(el('practice').getBoundingClientRect().bottom, innerWidth < innerHeight ? document.querySelector('nav').getBoundingClientRect().top : innerHeight) + 1,
      )
      el('planOptions').click()
      const out = [
        visible,
        el('settle').getClientRects().length,
        el('details').innerText.includes('Practice precautions'),
        el('beginPlan').innerText,
      ]
      el('dismiss').click()
      return out
    })
    assert.deepEqual(result, [true, 0, true, 'Begin · 5:00'])
  }
})
test('compact reveal keeps the trial in reach and the weekly plan optional, with one completion exit', async (t) => {
  const p = await open(t, { fresh: true })
  await p.setViewportSize({ width: 320, height: 568 })
  const r = await p.evaluate(() => {
    const el = (id) => document.getElementById(id)
    el('find').click()
    document.querySelector('[data-answer="0"]').click()
    document.querySelector('[data-goal="2"]').click()
    window.frame(700)
    const out = [
      el('trial').getBoundingClientRect().bottom <= innerHeight,
      !!el('previewWeeks'),
    ]
    el('trial').click()
    window.frame(27000)
    out.push(!!el('beginDay') && !!el('keepPace'), !!el('stopHere'))
    return out
  })
  assert.deepEqual(r, [true, true, true, false])
})
test('pages refresh after a change of local day without skipping lessons', async (t) => {
  const p = await returning(t)
  const result = await p.evaluate(() => {
    const el = (id) => document.getElementById(id)
    el('planOptions').click()
    el('minute1').click()
    el('beginPlan').click()
    window.frame(60000)
    el('done').click()
    const before = el('today').innerText
    const Original = Date
    window.Date = class extends Original {
      constructor(...args) {
        if (args.length) super(...args)
        else super(Original.now() + 86400000)
      }
    }
    document.dispatchEvent(new Event('visibilitychange'))
    return [before, el('today').innerText, JSON.parse(localStorage.path).lessons.length]
  })
  assert.match(result[0], /Day 2 complete/i)
  assert.match(result[1], /Day 3 of 21/i)
  assert.equal(result[2], 2)
})
test('revision keeps every saved session, source, rhythm and optional feeling across reload', async (t) => {
  const p = await open(t)
  await p.evaluate(
    () =>
      (localStorage.sessions = JSON.stringify(
        Array.from({ length: 121 }, (_, i) => ({ id: 0, time: 1700000000000 - i * 10000, length: 80 })),
      )),
  )
  await p.reload()
  await p.evaluate(() => {
    document.getElementById('toggle').click()
    window.frame(80000)
    document.querySelector('[data-feel="Calmer"]').click()
  })
  await p.reload()
  await p.evaluate(() => {
    document.querySelector('[data-tab=practice]').click()
    document.getElementById('showHistory').click()
  })
  assert.equal(await p.evaluate(() => JSON.parse(localStorage.sessions).length), 122)
  assert.match(await p.locator('#history').innerText(), /My Rhythm.*Calmer/s)
  assert.match(await p.locator('#history').innerText(), /4s.*4s/)
  await p.evaluate(() => {
    while (!document.getElementById('older').hidden) document.getElementById('older').click()
  })
  assert.equal(await p.locator('#history .row').count(), 122)
})
test('revision profile shortcuts, colours, vibration and sounds persist', async (t) => {
  const p = await returning(t)
  await p.evaluate(() => document.getElementById('identity').click())
  assert.ok(await p.locator('#profileSettings').isVisible())
  await p.evaluate(() => {
    const click = (id) => document.getElementById(id).click()
    click('profileSettings')
    click('displayPage')
    document.querySelector('[data-tone="Lagoon"]').click()
    click('soundPage')
  })
  assert.equal(await p.locator('[data-tone]').count(), 5)
  assert.ok((await p.locator('#sound option').count()) >= 8)
  await p.locator('#strength').selectOption('strong')
  await p.reload()
  const prefs = await p.evaluate(() => JSON.parse(localStorage.preferences))
  assert.deepEqual([prefs.tone, prefs.strength], ['Lagoon', 'strong'])
})
test('revision Studio offers nostril instructions before cues and an explicit start', async (t) => {
  const p = await open(t, { hash: '#preset=2' })
  await p.evaluate(() => document.getElementById('toggle').click())
  assert.match(await p.locator('#details').innerText(), /thumb/)
  assert.deepEqual(await p.evaluate(() => window.pulses), [])
  await p.evaluate(() => document.getElementById('readyTechnique').click())
  assert.equal(await p.locator('#phase').textContent(), 'Inhale left')
})
test('revision feedback links to the right path and Explore sessions without advancing twice', async (t) => {
  const p = await returning(t)
  const state = await p.evaluate(() => {
    const click = (id) => document.getElementById(id).click()
    click('planOptions')
    click('minute1')
    click('beginPlan')
    window.frame(60000)
    document.querySelector('#details [data-feel=Same]').click()
    click('done')
    click('allPractices')
    click('minuteCard')
    click('beginPlan')
    window.frame(60000)
    document.querySelector('#details [data-feel=Energised]').click()
    return [
      JSON.parse(localStorage.sessions).map((r) => [r.source, r.feeling]),
      JSON.parse(localStorage.path).lessons.length,
    ]
  })
  assert.deepEqual(state, [
    [
      ['Explore', 'Energised'],
      ['My Path', 'Same'],
    ],
    2,
  ])
})
test('revision portrait opens settings shortcuts and Studio colour changes pause safely', async (t) => {
  const p = await returning(t)
  assert.ok(await p.locator('#portraitProfile').isVisible())
  await p.evaluate(() => document.getElementById('portraitProfile').click())
  assert.ok(await p.locator('#profileSettings').isVisible())
  await p.evaluate(() => {
    document.getElementById('dismiss').click()
    document.querySelector('[data-tab=sanctuary]').click()
    document.getElementById('toggle').click()
    window.frame(1000)
    document.getElementById('colourButton').click()
  })
  assert.ok(await p.locator('#tones').isVisible())
  assert.equal(await p.locator('#views [data-view]').count(), 3)
  await p.evaluate(() => {
    document.querySelector('[data-tone="Violet"]').click()
    document.getElementById('dismiss').click()
    window.frame(10000)
  })
  assert.equal(await p.locator('#toneName').textContent(), 'Violet')
  assert.equal(await p.locator('#phase').textContent(), 'Paused')
  await p.evaluate(() => document.getElementById('toggle').click())
  assert.equal(await p.locator('#phase').textContent(), 'Inhale')
})

test('pocket shortcuts are allowlisted, wait for Begin and protect a paused session', async (t) => {
  const p = await returning(t)
  assert.equal(await p.evaluate(() => typeof window.openSection), 'function')
  const state = await p.evaluate(() => {
    const tab = () => document.querySelector('nav [aria-current=page]').dataset.tab
    const result = ['explore', 'unknown', 'path', 'studio'].map((id) => {
      window.openSection(id)
      return tab()
    })
    result.push(window.pulses.length)
    document.getElementById('toggle').click()
    window.frame(1400)
    window.openSection('explore')
    return [...result, tab(), document.getElementById('phase').textContent, localStorage.sessions]
  })
  assert.deepEqual(state, ['explore', 'explore', 'practice', 'sanctuary', 0, 'sanctuary', 'Paused', undefined])
})

test('pocket history restores a Studio draft without overwriting a later rhythm or trusting holds', async (t) => {
  const p = await returning(t)
  const custom = { id: -1, pattern: [3.5, 0, 5, 0], target: 2, mode: 'cycles' }
  await p.evaluate((value) => (localStorage.rhythm = JSON.stringify(value)), custom)
  await p.reload()
  await p.evaluate(() => {
    document.querySelector('[data-tab=sanctuary]').click()
    document.getElementById('toggle').click()
    window.frame(17000)
    const [last] = JSON.parse(localStorage.sessions)
    localStorage.sessions = JSON.stringify([last, { ...last, recipe: { ...last.recipe, pattern: [4,4,4,20] } }])
    localStorage.removeItem('rhythm')
  })
  await p.reload()
  await p.evaluate(() => document.getElementById('showHistory').click())
  const rows = p.locator('button.row', { hasText: 'Custom rhythm' })
  assert.equal(await rows.count(), 1)
  await rows.evaluate((el) => el.click())
  assert.equal(await p.locator('#estimate').innerText(), '0:17 · 2 cycles')
  assert.deepEqual(await p.evaluate(() => JSON.parse(localStorage.rhythm).pattern), [4, 0, 4, 0])
  await p.evaluate(() => document.getElementById('apply').click())
  assert.deepEqual(await p.evaluate(() => JSON.parse(localStorage.rhythm)), custom)
})

test('pocket replays reopen Explore and prior lessons without skipping the next day', async (t) => {
  const p = await returning(t)
  await p.evaluate(() => {
    const base = { id: -1, time: Date.now(), length: 60 }
    localStorage.sessions = JSON.stringify([
      { ...base, day: 1, character: 'spark', source: 'My Path' },
      { ...base, practice: 'anulom-vilom', source: 'Explore' },
    ])
  })
  await p.reload()
  await p.evaluate(() => document.getElementById('showHistory').click())
  const rows = p.locator('#history button.row')
  assert.equal(await rows.count(), 2)
  await rows.last().evaluate((el) => el.click())
  assert.match(await p.locator('#details').innerText(), /thumb/i)
  await p.evaluate(() => window.handleBack())
  await rows.first().evaluate((el) => el.click())
  assert.match(await p.locator('#details').innerText(), /replay/i)
  const state = await p.evaluate(() => {
    document.getElementById('minute1').click()
    document.getElementById('beginPlan').click()
    window.frame(60000)
    return [JSON.parse(localStorage.path).lessons.length, JSON.parse(localStorage.sessions)[0].day]
  })
  assert.deepEqual(state, [1, 1])
})
test('phone portrait keeps the rhythm action and six character names in view', async (t) => {
  const p = await returning(t)
  await p.setViewportSize({width:432, height:768})
  await p.evaluate(() => {
    document.querySelector('[data-tab=sanctuary]').click()
    document.getElementById('adjust').click()
  })
  const fits = await p.evaluate(async () => {
    await document.fonts.ready
    const bottom = (selector) => document.querySelector(selector).getBoundingClientRect().bottom
    const studio = bottom('#apply') <= bottom('#studio')
    document.getElementById('closeRhythm').click()
    document.querySelector('[data-tab=practice]').click()
    document.getElementById('changeDirection').click()
    await document.fonts.ready
    return [studio, bottom('.collection button:last-child small:last-child') <= innerHeight]
  })
  assert.deepEqual(fits, [true, true])
})

test('wellness disclosure and public privacy policy appear at entry and in Settings', async (t) => {
  const p = await open(t, { fresh: true })
  const notice = 'This app is not a medical device and does not diagnose, treat, cure, or prevent any medical condition. Always consult a healthcare professional for medical advice, diagnosis, or treatment.'
  await p.locator('#safetyInfo').dispatchEvent('click')
  for (const area of ['#details', '#comfort']) {
    if (area === '#comfort') {
      await p.evaluate(() => {
        const click=id=>document.getElementById(id).click()
        click('dismiss')
        click('browse')
    document.querySelector('[data-character]').click()
    click('keepCharacter')
        document.getElementById('settings').click()
      })
    }
    assert.ok((await p.locator(area).innerText()).includes(notice))
    assert.equal(await p.locator(area + ' a').first().getAttribute('href', { timeout: 1000 }), 'https://pranatma.com/privacy/')
  }
})

test('reminders and the widget wait for a first practice, then save only selected times', async (t) => {
  const p = await open(t, { fresh: true })
  const state = await p.evaluate(() => {
    const calls = []
    window.Android = { routine: () => 8, chooseRoutine: (n) => calls.push(n) }
    const click = (id) => document.getElementById(id).click()
    click('browse')
    document.querySelector('[data-character]').click()
    click('keepCharacter')
    const early = [!!document.getElementById('dailySetup')?.open, !!document.getElementById('remind')]
    click('planDay')
    window.frame(300000)
    click('done')
    if (document.getElementById('sheet').open) click('dismiss')
    click('remind')
    click('pinBreath')
    click('laterWidget')
    click('return0')
    click('return2')
    click('saveReturns')
    return [early, calls, !!document.getElementById('remind')]
  })
  assert.deepEqual(state, [[false, false], [-1, 5], false])
})

test('daily reflections survive reload as text and a finished path offers a guided week', async (t) => {
  const p = await returning(t, {
    version: 2,
    lessons: Array.from({ length: 21 }, (_, i) => '2025-01-' + String(i + 1).padStart(2, '0')),
  })
  assert.equal(await p.locator('#continueWeek').count(), 1)
  await p.evaluate(() => {
    const click = (id) => document.getElementById(id).click()
    click('planOptions')
    click('beginPlan')
    window.frame(600000)
  })
  await p.locator('#details .journal summary').click({ timeout: 3000 })
  await p.locator('#reflection').fill('My shoulders softened <b>today</b>')
  await p.evaluate(() => document.getElementById('saveReflection').click())
  await p.reload()
  await p.evaluate(() => document.getElementById('showHistory').click())
  assert.match(await p.locator('#history').innerText(), /softened <b>today<\/b>/)
  assert.equal(await p.evaluate(() => JSON.parse(localStorage.path).lessons.length), 21)
})
test('first use shows both choices becoming a character, then waits for a person',async t=>{
  const p=await open(t,{fresh:true})
  assert.equal(await p.locator('#skipDiscovery,#skipQuestion,#exploreNow').count(),0)
  const result=await p.evaluate(()=>{
    const click=id=>document.getElementById(id).click()
    click('find')
    document.querySelector('[data-answer="0"]').click()
    document.querySelector('[data-goal="1"]').click()
    const blend=document.querySelector('.blend').textContent
    window.frame(0)
    const early=!!document.getElementById('trial')
    window.frame(700)
    const stages=[blend,early,!!document.getElementById('trial'),document.getElementById('journeyTitle').textContent]
    const before=localStorage.hasSelectedCharacter
    click('keepCharacter')
    return [stages,before,localStorage.hasSelectedCharacter]
  })
  assert.deepEqual(result,[['I feel stressedFeel fresh',false,true,'Sūrya'],undefined,'true'])
})

test('gold classics show settle, both hold phases, own pace and no session navigation',async t=>{
  const p=await returning(t)
  const result=await p.evaluate(()=>{
    const el=id=>document.getElementById(id)
    el('allPractices').click()
    document.querySelector('[data-entry=box]').click()
    el('beginPlan').click()
    const steps=[0,1000,4000,4000,4000,4000].map(d=>{
      window.frame(d)
      return el('phase').textContent+el('number').textContent
    })
    el('letGo').click()
    return [steps,el('number').textContent,getComputedStyle(document.querySelector('nav')).display]
  })
  assert.deepEqual(result,[['Settle5','Settle4','Inhale4','Hold4','Exhale4','Pause4'],'','none'])
})
// A stand-in for the Android service: it keeps the state the page handed over.
const handset = () => {
  const host = (window.phone = { calls: [], state: 'none', at: 0, buzz: [] })
  window.Android = {
    pulse: (name) => host.buzz.push(name),
    soundBlock: () => host.quiet || '',
    carry: (title, cues, elapsed, length, volume, running, aloud) => {
      host.calls.push({ title, cues, elapsed, length, volume, running, aloud })
      host.state = !cues ? 'none' : running ? 'running' : 'paused'
      host.at = elapsed
      return true
    },
    carried: () => host.state + ' ' + host.at,
  }
}
test('a session goes on while the app is out of sight and follows the controls outside', async (t) => {
  const p = await returning(t, undefined, handset)
  const r = await p.evaluate(() => {
    const el = (id) => document.getElementById(id)
    const out = []
    el('planOptions').click()
    el('beginPlan').click()
    const first = window.phone.calls.at(-1)
    out.push([first.title, first.length, first.running, first.cues.split('\n').slice(0, 4)])
    window.pausePractice(true)
    out.push(el('toggle').textContent)
    window.phone.buzz.length = 0
    window.phone.at = 61000
    window.syncSession(true)
    out.push([el('toggle').textContent, el('summary').textContent, window.phone.buzz.length])
    Object.assign(window.phone, { state: 'paused', at: 90000 })
    window.syncSession()
    out.push([el('toggle').textContent, el('phase').textContent])
    el('toggle').click()
    const again = window.phone.calls.at(-1)
    out.push([again.running, Math.abs(again.elapsed - 90000) < 300])
    window.pausePractice(true)
    Object.assign(window.phone, { state: 'done', at: first.length })
    window.syncSession()
    out.push([el('sheetTitle').textContent, JSON.parse(localStorage.getItem('path')).lessons.length])
    return out
  })
  assert.equal(r[0][0], 'Find your seat')
  assert.deepEqual(r[0].slice(1, 3), [300000, true])
  assert.match(r[0][3][0], /^0\|d\|0\.55\/p\d/)
  assert.match(r[0][3][1], /^0\|b\|0\.7\d*,1$/)
  assert.match(r[0][3][2], /^0\|w\|0\.9,1\.1;/)
  assert.equal(r[0][3][3], '0|s|Settle')
  assert.equal(r[1], 'Pause')
  assert.deepEqual([r[2][0], r[2][2]], ['Pause', 0])
  assert.match(r[2][1], /3:59 left/)
  assert.deepEqual(r.slice(3), [['Resume', 'Paused'], [true, true], ['Practice complete', 2]])
})
test('End practice in the notification closes a session that has barely begun without saving it', async (t) => {
  const p = await returning(t, undefined, handset)
  const r = await p.evaluate(() => {
    window.openSection('begin-minute')
    const begun = [document.getElementById('toggle').textContent, window.phone.calls.at(-1).title]
    window.phone.state = 'none'
    window.syncSession()
    return [begun, document.body.classList.contains('immersive'), (JSON.parse(localStorage.getItem('sessions')) || []).length]
  })
  assert.deepEqual(r, [['Pause', 'One quiet minute'], false, 0])
})
test('a reminder begins today’s practice at once, even from a cold start, and never adds a hold', async (t) => {
  const p = await returning(t, undefined, handset, '#begin=today')
  const r = await p.evaluate(() => [document.getElementById('toggle').textContent, document.querySelectorAll('#arrival').length, window.phone.calls.at(-1)])
  assert.deepEqual([r[0], r[1], r[2].title], ['Pause', 0, 'Find your seat'])
  assert.doesNotMatch(r[2].cues, /\|s\|Hold/)
})
test('Today leads to Techniques, and Explore opens on them', async (t) => {
  const p = await returning(t)
  const r = await p.evaluate(() => {
    const el = (id) => document.getElementById(id)
    const shown = () => [!el('explore').hidden, !el('techniques').hidden, !el('moments').hidden]
    el('allPractices').click()
    const first = shown()
    el('showMoments').click()
    const breaks = shown()
    document.querySelector('[data-tab=explore]').click()
    const again = shown()
    document.querySelector('[data-tab=practice]').click()
    return [first, breaks, again, document.querySelectorAll('#today button').length <= 8, el('libraryPages').textContent.trim().split('\n')[0]]
  })
  assert.deepEqual(r, [[true, true, false], [true, false, true], [true, true, false], true, 'Techniques'])
})
test('every technique and hand position opens one YouTube video outside the app', async (t) => {
  const p = await returning(t)
  const r = await p.evaluate(() => {
    const el = (id) => document.getElementById(id)
    el('allPractices').click()
    return [...document.querySelectorAll('#techniques [data-entry]')].map((row) => {
      row.click()
      const main = [...document.querySelectorAll('.intent .watch')].map((a) => a.href + ' ' + a.getAttribute('aria-label'))
      const hands = [...document.querySelectorAll('.mudra .watch')].map((a) => a.href)
      el('dismiss').click()
      return [main, hands]
    })
  })
  assert.equal(r.length, 16)
  const one = /^https:\/\/www\.youtube\.com\/watch\?v=[\w-]{11}$/
  for (const [main, hands] of r) {
    assert.equal(main.length, 1)
    assert.match(main[0], /^https:\/\/www\.youtube\.com\/watch\?v=[\w-]{11} Watch .+ on YouTube\. Opens outside the app\.$/)
    assert.equal(new Set(hands).size, 9)
    for (const link of hands) assert.match(link, one)
  }
  assert.equal(new Set(r.map(([main]) => main[0].slice(0, 43))).size, 16)
})
test('no button is an outlined pill, and Begin carries a golden light that motion settings can stop', async (t) => {
  const p = await returning(t)
  const r = await p.evaluate(async () => {
    const el = (id) => document.getElementById(id)
    const outlined = []
    const scan = (where) => {
      for (const b of (el('sheet').open ? el('sheet') : document).querySelectorAll('button, a.chip, .blob')) {
        const s = getComputedStyle(b)
        if (b.offsetWidth && !b.closest('nav, #views, #tones') && parseFloat(s.borderTopWidth) && !/, 0\)|transparent/.test(s.borderTopColor) && parseFloat(s.borderLeftWidth)) outlined.push(where + ' ' + (b.id || b.className || b.textContent))
      }
    }
    const glow = (id) => getComputedStyle(el(id), '::before').animationName
    scan('today')
    const today = glow('planDay')
    el('planOptions').click()
    for (const d of el('details').querySelectorAll('details')) d.open = true
    scan('lesson')
    const lesson = glow('beginPlan')
    document.documentElement.classList.add('reduce')
    const still = glow('beginPlan')
    document.documentElement.classList.remove('reduce')
    el('dismiss').click()
    el('schedule').click()
    scan('ritual')
    el('dismiss').click()
    el('identity').click()
    scan('menu')
    el('dismiss').click()
    el('settings').click()
    scan('settings')
    el('dismiss').click()
    el('showHistory').click()
    scan('history')
    for (const tab of ['explore', 'sanctuary', 'studio']) {
      document.querySelector(`[data-tab=${tab}]`)?.click()
      scan(tab)
    }
    return [outlined, today, lesson, still]
  })
  assert.deepEqual(r, [[], 'shine', 'shine', 'none'])
})
test('gold app includes Orb, active day palettes, quick entry and source pills',async t=>{
  const p=await returning(t,{version:2,active:['2026-01-01','2026-01-02','2026-01-03']})
  assert.equal(await p.locator('#orbView,#allPractices,#sourceFilter button,[data-tone="Moonlight Silver"]').count(),7)
})
test('milestones change the rendered guide and restore the chosen view', async t => {
  const p = await returning(t, {version:2,active:Array.from({length:14},(_,i)=>'2026-01-'+String(i+1).padStart(2,'0'))})
  assert.equal(await p.locator('[data-tone]').count(),8)
  await p.locator('[data-tone="Moonlight Silver"]').dispatchEvent('click')
  await p.reload()
  assert.match(await p.locator('#bloom').evaluate(el=>el.style.filter),/grayscale/)
  await p.locator('[data-tab=sanctuary]').dispatchEvent('click')
  await p.locator('#orbView').dispatchEvent('click')
  await p.reload()
  await p.locator('[data-tab=sanctuary]').dispatchEvent('click')
  assert.equal(await p.locator('#orbView').getAttribute('aria-pressed'),'true')
})
test('short screens fit welcome, both questions, attunement, reveal and the quick check-in', async t=>{
  const p=await open(t,{fresh:true})
  for (const [width,height] of [[320,568],[390,844],[568,320],[844,390]]) {
    await p.setViewportSize({width,height})
    await p.evaluate(()=>localStorage.clear())
    await p.reload()
    const overflow = await p.evaluate(async ()=>{
      await document.fonts.ready
      const issues=[]
      const click = id=>document.getElementById(id).click()
      const measure = () => {
        const d=document.getElementById('discovery')
        const scene=document.getElementById('journeyBody')
        if (d.scrollHeight > d.clientHeight + 1 || d.scrollWidth > d.clientWidth + 1)
          issues.push([scene.className,d.scrollHeight-d.clientHeight,d.scrollWidth-d.clientWidth])
      }
      measure()
      click('find')
      measure()
      document.querySelector('[data-answer="0"]').click()
    document.querySelector('[data-goal="2"]').click()
      measure()
      window.frame(700)
      measure()
      for (const [open,close] of [['matchBreath','backStep'],['changeComfort','backStep']]) {
        click(open)
        measure()
        click(close)
      }
      document.getElementById('another').click()
      measure()
      click('backStep')
      click('trial')
      window.frame(24000)
      measure()
      return issues
    })
    assert.deepEqual(overflow,[],String(width)+' '+JSON.stringify(overflow))
  }
})
test('one tap opens the Android share sheet and never exports notes or feelings',async t=>{
  const p=await returning(t)
  await p.evaluate(()=>{
    window.exports=[]
    window.Android={exportCard:(src,text,save)=>window.exports.push([src.startsWith('data:image/png;base64,'),text,save])}
    const click=id=>document.getElementById(id).click()
    click('planOptions')
    click('minute1')
    click('beginPlan')
    window.frame(60000)
    document.getElementById('reflection').value='private note'
    click('saveReflection')
    document.querySelector('[data-feel="Calmer"]').click()
    const share=document.querySelector('#details [data-share]')
    share.click()
    share.click()
  })
  await p.waitForFunction(()=>window.exports.length,null,{polling:50,timeout:6000})
  await p.evaluate(()=>document.querySelector('#details [data-style]').click())
  await p.waitForSelector('#postcard:not([hidden])',{timeout:6000})
  await p.evaluate(()=>document.getElementById('saveArt').click())
  await p.waitForFunction(()=>window.exports.length>1,null,{polling:50,timeout:6000})
  const result=await p.evaluate(()=>[window.exports,document.getElementById('postcard').alt])
  assert.deepEqual(result[0].map(([ok,,save])=>[ok,save]),[[true,false],[true,true]])
  assert.match(result[0][0][1],/https:\/\/pranatma.com\//)
  assert.doesNotMatch(JSON.stringify(result),/calmer/i)
  assert.doesNotMatch(JSON.stringify(result),/private note/)
})
test('reminder setup previews the selected scene and saves three local wall clock times',async t=>{
  const p=await open(t,{fresh:true})
  const state=await p.evaluate(()=>{
    const calls=[]
    window.Android={routine:()=>8,reminderMinute:i=>[480,780,1200][i],
      setTimes:(...times)=>calls.push(times),chooseRoutine:n=>calls.push(n)}
    const click=id=>document.getElementById(id).click()
    click('browse')
    document.querySelector('[data-character]').click()
    click('keepCharacter')
    click('planDay')
    window.frame(300000)
    click('done')
    if (document.getElementById('sheet').open) click('dismiss')
    click('remind')
    const widget=document.querySelector('.widgetSample img').getAttribute('src')
    click('laterWidget')
    click('return2')
    const scene=document.getElementById('noticeArt').getAttribute('src')
    document.getElementById('time2').value='21:15'
    click('saveReturns')
    return [widget,scene,calls]
  })
  assert.match(state[0],/^data:image\/svg/)
  assert.deepEqual(state.slice(1),['evening.webp',[[480,780,1275],4]])
})
test('shield shelf rewards each course day, keeps the trophy across repeats and exports no reflection', async t=>{
  const lessons=Array.from({length:20},(_,i)=>'2025-02-'+String(i+1).padStart(2,'0'))
  const p=await returning(t,{version:2,lessons})
  const state=await p.evaluate(()=>{
    const click=id=>document.getElementById(id).click()
    click('showMap')
    click('showShelf')
    const before=document.querySelectorAll('[data-shield]:enabled').length
    click('dismiss')
    click('showToday')
    click('planOptions')
    click('minute1')
    click('beginPlan')
    window.frame(60000)
    document.getElementById('reflection').value='private thought'
    click('saveReflection')
    click('done')
    const trophy=document.querySelector('.award h2').textContent
    click('viewShelf')
    const designs=new Set(Array.from(document.querySelectorAll('[data-shield] img'),img=>img.src))
    click('trophy')
    click('styleAward')
    return [before,trophy,designs.size]
  })
  assert.deepEqual(state,[20,'The Constellation Cup',21])
  await p.waitForSelector('#postcard:not([hidden])',{timeout:5000})
  assert.doesNotMatch(await p.locator('#details').innerText(),/private thought/)
  assert.match(await p.locator('#postcard').getAttribute('alt'),/21 days complete/)
  await p.evaluate(()=>{
    for(const at of ['#dismiss','#nextPath','[data-way="first"]','#walk','#showMap','#showShelf']) document.querySelector(at).click()
  })
  assert.equal(await p.locator('[data-shield]:enabled').count(),21)
  await p.locator('[data-shield="7"]').dispatchEvent('click')
  await p.locator('#styleAward').dispatchEvent('click')
  await p.waitForSelector('#postcard:not([hidden])',{timeout:5000})
  assert.match(await p.locator('#postcard').getAttribute('alt'),/Day 7 of 21/)
})

test('canvas failure still allows timed breathing and pause', async t => {
  const page = await open(t)
  await page.addInitScript(() => { HTMLCanvasElement.prototype.getContext = () => null })
  await page.reload()
  await page.evaluate(() => {
    document.getElementById('toggle').click()
    window.frame(4500)
  })
  assert.equal(await page.locator('#phase').textContent(), 'Exhale')
  await page.locator('#toggle').click()
  assert.equal(await page.locator('#phase').textContent(), 'Paused')
})

test('renderer recovery defers canvas and keeps normal controls available', async t => {
  const page = await open(t, {hash: '?recovery=1#studio'})
  assert.match(await page.locator('#toggle').evaluate(el => getComputedStyle(el).fontFamily), /^system-ui/)
  assert.equal(await page.locator('#landscape').evaluate(el => getComputedStyle(el).backgroundImage), 'none')
  assert.ok(await page.locator('#visual.simple').isVisible())
  assert.ok(await page.locator('#bloom').isHidden())
  await page.locator('#toggle').click()
  await page.evaluate(() => window.frame(1500))
  assert.equal(await page.locator('#phase').textContent(), 'Inhale')
})


test('older WebViews initialise both Studio controls and can begin and pause', async (t) => {
  const page = await open(t, { android: true, legacy: true })
  assert.equal(await page.locator('#toggle').textContent(), 'Begin practice')
  assert.equal(await page.locator('#adjust svg').count(), 1)
  await page.locator('#toggle').click()
  assert.equal(await page.locator('#toggle').textContent(), 'Pause')
  await page.locator('#toggle').click()
  assert.equal(await page.locator('#phase').textContent(), 'Paused')
})

test('offline startup remains interactive when all subsidiary asset requests fail', async t => {
  const page = await browser.newPage({ viewport: { width: 390, height: 810 } })
  t.after(() => page.close())
  await page.route('**/*', route => route.request().resourceType() === 'document'
    ? route.fulfill({ path: resolve(root, 'index.html') })
    : route.abort())
  await page.goto('https://pranatma.invalid/index.html')
  assert.equal(await page.evaluate(() => window.pranatmaReady), true)
  await page.locator('#arrival').waitFor({ state: 'detached', timeout: 9000 })
  await page.locator('#browse').click({ timeout: 2000 })
  await page.locator('[data-character]').first().click()
  await page.locator('#keepCharacter').click()
  await page.locator('[data-tab=sanctuary]').click()
  await page.locator('#settings').click()
  assert.ok(await page.locator('#sheet').isVisible())
  await page.keyboard.press('Escape')
  await page.locator('#toggle').click()
  assert.equal(await page.locator('#toggle').textContent(), 'Pause')
})

test('hostile saved records stay plain text and an impossible duration is dropped', async (t) => {
  const page = await returning(t)
  await page.evaluate(() => {
    const markup = '<img src=x onerror="window.injected=1">'
    const base = { id: 0, time: 1750000000000, length: 60 }
    localStorage.setItem('sessions', JSON.stringify([
      { ...base, note: markup, rhythm: markup, source: markup, practice: markup, character: markup, day: markup, feeling: markup, recipe: markup },
      { ...base, length: 1e308 },
      { ...base, length: 1e308 },
    ]))
    localStorage.setItem('preferences', JSON.stringify({ tone: 'constructor', sound: markup, view: markup, strength: markup, volume: markup }))
  })
  await page.reload()
  const result = await page.evaluate(() => {
    document.querySelector('[data-tab=practice]').click()
    document.getElementById('showHistory').click()
    return {
      total: document.getElementById('total').textContent,
      note: document.getElementById('history').textContent.includes('<img src=x'),
      elements: document.querySelectorAll('img[src="x"]').length,
      injected: window.injected,
    }
  })
  assert.deepEqual(result, { total: '1 session · 1:00', note: true, elements: 0, injected: undefined })
})
test('injected markup cannot run a handler next to the Android bridge', async (t) => {
  const page = await returning(t)
  const ran = await page.evaluate(async () => {
    document.getElementById('details').innerHTML = '<img src="data:," onerror="window.injected=1">'
    await new Promise((done) => setTimeout(done, 200))
    return window.injected
  })
  assert.equal(ran, undefined)
})
test('reset asks Android to delete cards kept for sharing', async (t) => {
  const page = await returning(t)
  const calls = await page.evaluate(() => {
    const seen = []
    window.Android = { chooseRoutine: (n) => seen.push(n), clearCards: () => seen.push('cards') }
    document.getElementById('reset').click()
    document.getElementById('confirmReset').click()
    return seen
  })
  assert.deepEqual(calls, [0, 'cards'])
})

test('settling can be skipped and the closing rest can end early, both with full credit', async (t) => {
  const p = await returning(t)
  const r = await p.evaluate(() => {
    const el = (id) => document.getElementById(id)
    const state = () => [el('phase').textContent, el('skipStep').hidden ? '' : el('skipStep').textContent, el('letGo').hidden]
    el('planOptions').click()
    el('minute1').click()
    el('beginPlan').click()
    const settle = state()
    window.frame(1000)
    el('skipStep').click()
    el('letGo').click()
    const started = state()
    window.frame(1000)
    window.pausePractice()
    const paused = state()
    el('toggle').click()
    window.frame(55000)
    const closing = [...state(), el('summary').textContent]
    el('skipStep').click()
    const log = JSON.parse(localStorage.sessions)
    return { settle, started, paused, closing, log, lessons: JSON.parse(localStorage.path).lessons.length, open: el('sheet').open }
  })
  assert.deepEqual(r.settle, ['Settle', 'Start now', true])
  assert.deepEqual(r.started, ['Inhale', '', false])
  assert.deepEqual(r.paused, ['Paused', '', false])
  assert.deepEqual(r.closing, ['Rest', 'Finish now', true, 'Come back slowly. Breathe as you like.'])
  assert.equal(r.log.length, 1)
  assert.equal(r.log[0].length, 56)
  assert.equal(r.lessons, 2)
  assert.equal(r.open, true)
})
test('chosen settle and closing times persist, reset and survive malformed storage', async (t) => {
  const p = await returning(t)
  const pick = () => p.evaluate(() => {
    document.getElementById('planOptions').click()
    const read = ['settle', 'closing'].map((id) => document.getElementById(id).value)
    for (const [id, value] of [['settle', 12], ['closing', 20]]) {
      const input = document.getElementById(id)
      input.value = value
      input.dispatchEvent(new Event('input'))
    }
    return [...read, document.getElementById('outline').textContent]
  })
  assert.deepEqual((await pick()).slice(0, 2), ['5', '10'])
  await p.reload()
  const saved = await pick()
  assert.deepEqual(saved.slice(0, 2), ['12', '20'])
  assert.match(saved[2], /Settle · 0:12/)
  await p.evaluate(() => localStorage.setItem('preferences', '{"settle":"<b>","closing":900}'))
  await p.reload()
  assert.deepEqual((await pick()).slice(0, 2), ['5', '10'])
  await p.evaluate(() => {
    document.getElementById('dismiss').click()
    document.getElementById('reset').click()
    document.getElementById('confirmReset').click()
  })
  assert.deepEqual(await p.evaluate(() => [settings.settle, settings.closing]), [null, null])
})
test('a soft bell opens and closes a lesson, and never sounds in quiet practice', async (t) => {
  for (const quiet of [false, true]) {
    const p = await returning(t, { quiet })
    const bells = await p.evaluate(() => {
      const seen = []
      const original = shimmer
      shimmer = (name) => { seen.push(name); return original(name) }
      const el = (id) => document.getElementById(id)
      el('planOptions').click()
      el('minute1').click()
      el('beginPlan').click()
      window.frame(5000)
      window.frame(45000)
      window.frame(1000)
      return seen.filter((name) => name === 'bell').length
    })
    assert.equal(bells, quiet ? 0 : 2)
  }
})
test('settling and closing controls fit small, rotated and enlarged screens', async (t) => {
  const p = await returning(t)
  for (const [width, height] of [[320, 568], [568, 320], [390, 844]]) {
    await p.setViewportSize({ width, height })
    const fits = await p.evaluate(() => {
      const el = (id) => document.getElementById(id)
      const check = () => ['skipStep', 'summary', 'toggle', 'adjust'].every((id) => {
        // Measure the words of the summary, not the empty space around them.
        const range = document.createRange()
        range.selectNodeContents(el(id))
        const b = (id === 'summary' ? range : el(id)).getBoundingClientRect()
        return b.width > 0 && b.left >= 0 && b.right <= innerWidth && b.bottom <= innerHeight && b.top >= 0
      }) && el('skipStep').getBoundingClientRect().height >= 44 &&
        el('skipStep').getBoundingClientRect().top >= el('visual').getBoundingClientRect().top &&
        el('skipStep').getBoundingClientRect().bottom <= el('summary').getBoundingClientRect().top &&
        el('summary').getBoundingClientRect().bottom <= el('toggle').getBoundingClientRect().top
      el('planOptions').click()
      document.querySelector('[data-minutes="5"]').click()
      el('beginPlan').click()
      const settle = check()
      window.frame(290000)
      const closing = [el('phase').textContent, check(), el('summary').textContent]
      el('adjust').click()
      return [settle, ...closing]
    })
    assert.deepEqual(fits, [true, 'Rest', true, 'Cup your warm palms over your closed eyes.'], width + 'x' + height)
  }
})

test('each phase, set and finish has its own touch, silent in quiet practice and own pace', async (t) => {
  for (const quiet of [false, true]) {
    const p = await returning(t, { character: 'giant', quiet })
    const r = await p.evaluate(() => {
      window.Android = { pulse: (name) => { window.pulses.push(name) } }
      const el = (id) => document.getElementById(id)
      const play = (entry, steps) => {
        el('allPractices').click()
        document.querySelector('[data-entry=' + entry + ']').click()
        el('beginPlan').click()
        window.pulses = []
        for (const ms of steps) window.frame(ms)
        return window.pulses
      }
      const box = play('box', [5000, 4000, 4000, 4000])
      el('letGo').click()
      window.frame(4000)
      const own = [...window.pulses]
      el('adjust').click()
      return { box, own }
    })
    assert.deepEqual(r.own, quiet ? [] : ['inhale:giant', 'hold', 'exhale:giant', 'pause', 'stop'])
  }
  const p = await returning(t, { character: 'giant' })
  const lesson = await p.evaluate(() => {
    window.Android = { pulse: (name) => { window.pulses.push(name) } }
    document.getElementById('planOptions').click()
    document.getElementById('minute1').click()
    document.getElementById('beginPlan').click()
    window.frame(52000)
    window.pulses = []
    window.frame(1000)
    window.frame(7000)
    return window.pulses
  })
  assert.deepEqual(lesson, ['turn', 'complete'])
})
test('Test vibration plays the chosen strength, stops when closed and explains a phone that cannot vibrate', async (t) => {
  const p = await returning(t, { character: 'vessel' })
  await p.setViewportSize({ width: 320, height: 568 })
  await p.evaluate(() => {
    window.Android = { pulse: (name) => { window.pulses.push(name); return !window.blocked } }
    document.getElementById('settings').click()
    document.getElementById('soundPage').click()
  })
  await p.locator('#strength').selectOption('strong')
  await p.evaluate(() => { window.pulses = [] })
  await p.locator('#testHaptic').click()
  await p.waitForFunction(() => window.pulses.includes('exhale:vessel-strong'), null, { polling: 50, timeout: 5000 })
  assert.deepEqual(await p.evaluate(() => window.pulses.filter((name) => name !== 'stop')), ['inhale:vessel-strong', 'exhale:vessel-strong'])
  const box = await p.locator('#testHaptic').boundingBox()
  const panel = await p.locator('#sounds .panel:has(#testHaptic)').boundingBox()
  assert.ok(box.x + box.width <= panel.x + panel.width && box.height >= 44)
  const rest = await p.evaluate(async () => {
    window.pulses = []
    document.getElementById('testHaptic').click()
    document.getElementById('dismiss').click()
    await new Promise((r) => setTimeout(r, 1500))
    const closed = window.pulses.slice(window.pulses.indexOf('inhale:vessel-strong'))
    window.blocked = true
    document.getElementById('settings').click()
    document.getElementById('soundPage').click()
    document.getElementById('testHaptic').click()
    const said = document.getElementById('hapticNote').textContent
    document.getElementById('haptic').click()
    return [closed, said, document.getElementById('testHaptic').disabled]
  })
  assert.deepEqual(rest[0], ['inhale:vessel-strong', 'stop'])
  assert.match(rest[1], /vibrat/i)
  assert.equal(rest[2], true)
})

const hour = (p, value) => p.addInitScript((h) => {
  window.hour = h
  Date.prototype.getHours = () => window.hour
}, value)
const shade = () => [document.documentElement.classList.contains('light'), document.querySelector('meta[name=theme-color]').content]
test('the app is light by day and dark by evening, and a fixed choice wins until reset', async (t) => {
  const p = await returning(t)
  const pick = (value) => p.evaluate((v) => {
    const el = document.getElementById('theme')
    el.value = v
    el.dispatchEvent(new Event('input'))
  }, value)
  const day = [true, '#fbf5ea'], dusk = [false, '#0b141f']
  for (const [h, want] of [[5, dusk], [6, day], [17, day], [18, dusk], [23, dusk]]) {
    await hour(p, h)
    await p.reload()
    assert.deepEqual(await p.evaluate(shade), want, 'hour ' + h)
  }
  assert.equal(await p.locator('#theme').inputValue(), 'auto')
  await pick('light')
  await p.reload()
  assert.deepEqual(await p.evaluate(shade), day)
  await pick('dark')
  await hour(p, 12)
  await p.reload()
  assert.deepEqual(await p.evaluate(shade), dusk)
  await p.evaluate(() => { document.getElementById('reset').click(); document.getElementById('confirmReset').click() })
  assert.deepEqual([await p.locator('#theme').inputValue(), await p.evaluate(shade)], ['auto', day])
})
test('older saved themes migrate and malformed ones follow the time of day', async (t) => {
  const p = await returning(t)
  await hour(p, 21)
  for (const [saved, want] of [['{"light":true}', 'light'], ['{"light":false}', 'auto'], ['{"theme":"<b>"}', 'auto'], ['{"theme":"dark","light":true}', 'dark']]) {
    await p.evaluate((v) => localStorage.setItem('preferences', v), saved)
    await p.reload()
    assert.equal(await p.locator('#theme').inputValue(), want, saved)
  }
})
test('dusk never changes the light in the middle of a session', async (t) => {
  const p = await returning(t)
  await hour(p, 17)
  await p.reload()
  const r = await p.evaluate(() => {
    const el = (id) => document.getElementById(id)
    const light = () => document.documentElement.classList.contains('light')
    el('planOptions').click()
    el('beginPlan').click()
    window.frame(6000)
    window.hour = 18
    window.dispatchEvent(new Event('focus'))
    const during = light()
    el('adjust').click()
    return [during, light()]
  })
  assert.deepEqual(r, [true, false])
})
test('system bar icons follow what is on screen, once per change', async (t) => {
  const p = await returning(t)
  await hour(p, 12)
  await p.addInitScript(() => {
    window.chrome_ = []
    window.Android = { pulse() {}, setThemeChrome: (light) => { window.chrome_.push(light) } }
  })
  await p.reload()
  await p.locator('#arrival').waitFor({ state: 'detached', timeout: 9000 })
  // The opening mark is always dark.
  assert.deepEqual(await p.evaluate(() => window.chrome_), [false, true])
  const r = await p.evaluate(() => {
    const el = (id) => document.getElementById(id)
    window.chrome_ = []
    el('planOptions').click()
    el('beginPlan').click()
    window.frame(6000)
    el('night').click()
    window.frame(1000)
    window.frame(1000)
    el('dim').click()
    window.frame(1000)
    return window.chrome_
  })
  assert.deepEqual(r, [false, true])
})
test('controls stay clear of notches, gesture bars and side cutouts, while the landscape fills the screen', async (t) => {
  const p = await returning(t)
  for (const [width, height, ...inset] of [[320, 568, 24, 0, 48, 0], [360, 640, 32, 0, 24, 0], [390, 844, 47, 0, 34, 0], [640, 360, 24, 48, 0, 40], [844, 390, 0, 47, 21, 47]]) {
    await p.setViewportSize({ width, height })
    const bad = await p.evaluate(([top, right, bottom, left]) => {
      window.setInsets(top, right, bottom, left)
      const el = (id) => document.getElementById(id)
      const out = []
      const check = (screen, ids) => {
        const area = el('landscape').getBoundingClientRect()
        if (area.top !== 0 || area.bottom !== innerHeight || area.width !== innerWidth) out.push(screen + ' landscape')
        for (const id of ids) {
          const node = typeof id === 'string' ? el(id) : id
          const b = node.getBoundingClientRect()
          if (!b.width || b.top < top - .5 || b.left < left - .5 || b.right > innerWidth - right + .5 || b.bottom > innerHeight - bottom + .5)
            out.push([screen, node.id || node.textContent, b.left, b.top, b.right, b.bottom].join(' '))
        }
      }
      const tabs = () => Array.from(document.querySelectorAll('nav button'))
      const open = (tab) => document.querySelector('[data-tab=' + tab + ']').click()
      open('sanctuary')
      const brand = document.createRange()
      brand.selectNodeContents(el('identity'))
      const mark = brand.getBoundingClientRect(), menu = document.querySelector('nav').getBoundingClientRect()
      if (mark.right > menu.left && mark.bottom > menu.top) out.push('brand under the menu ' + mark.right + ' ' + menu.left)
      check('studio', ['audio', 'settings', 'toggle', 'adjust', ...tabs()])
      open('practice')
      check('today', ['settings', 'planOptions', ...tabs()])
      el('planOptions').click()
      check('sheet', ['dismiss'])
      el('beginPlan').click()
      check('session', ['settings', 'toggle', 'adjust', 'skipStep'])
      el('adjust').click()
      location.hash = '#characters'
      window.dispatchEvent(new Event('hashchange'))
      check('gallery', [document.querySelector('.journey-bar')])
      location.hash = ''
      journey.reset()
      return out
    }, inset)
    assert.deepEqual(bad, [], width + 'x' + height)
  }
  assert.equal(await p.evaluate(() => {
    window.setInsets(NaN, '9px', -5, 9999)
    return ['top', 'right', 'bottom', 'left'].map((side) => document.documentElement.style.getPropertyValue('--inset-' + side)).join()
  }), '0px,0px,0px,0px')
})

const boxAt = `(view) => {
  const el = (id) => document.getElementById(id)
  el('allPractices').click()
  document.querySelector('[data-entry=box]').click()
  el('beginPlan').click()
  el(view + 'View').click()
}`
test('the orb is drawn from the breath alone: still in holds, distinct by character, exact after switching views', async (t) => {
  const looks = []
  for (const character of ['spark', 'giant', 'alchemist', 'sentinel', 'architect', 'vessel']) {
    const p = await returning(t, { character })
    await p.evaluate('(' + boxAt + ')("orb")')
    const r = await p.evaluate(() => {
      const el = (id) => document.getElementById(id)
      const ink = el('silk').getContext('2d')
      const n = el('silk').width
      // A ring through the silk, inside the rim that carries the light during a hold.
      const ring = () => Array.from({ length: 90 }, (_, i) => {
        const a = (i * Math.PI) / 45
        return Array.from(ink.getImageData(n / 2 + Math.cos(a) * n * 0.24, n / 2 + Math.sin(a) * n * 0.24, 1, 1).data).join()
      }).join('/')
      window.frame(5000)
      window.frame(2000)
      const middle = ring()
      el('waveView').click()
      el('bloomView').click()
      el('orbView').click()
      const switched = ring() === middle && el('number').textContent
      window.frame(2800)
      const hold = ring()
      window.frame(2000)
      const held = ring()
      window.frame(1200)
      window.frame(2000)
      return { middle, switched, moved: hold !== middle, still: hold === held, phase: el('phase').textContent }
    })
    assert.deepEqual([r.switched, r.moved, r.still, r.phase], ['2', true, true, 'Exhale'], character)
    looks.push(r.middle)
  }
  assert.equal(new Set(looks).size, 6)
})
test('the wave bead stays on the curve, the way ahead is softer, and reduced motion holds the cycle still', async (t) => {
  const p = await returning(t)
  await p.evaluate('(' + boxAt + ')("wave")')
  const r = await p.evaluate(() => {
    const calls = { arcs: [], text: [], dash: 0 }
    const proto = CanvasRenderingContext2D.prototype
    const { arc, fillText, setLineDash } = proto
    proto.arc = function (...a) { if (this.canvas.id === 'trace') calls.arcs.push(a); return arc.apply(this, a) }
    proto.fillText = function (...a) { calls.text.push(a[0]); return fillText.apply(this, a) }
    proto.setLineDash = function (a) { calls.dash++; return setLineDash.call(this, a) }
    const y = []
    for (const ms of [5000, 1000, 1000, 1000, 1000, 2000, 2000, 2000]) {
      window.frame(ms)
      y.push(calls.arcs.at(-1)[1])
    }
    const h = document.getElementById('trace').clientHeight
    const base = h * 0.8, top = Math.max(36, h * 0.12)
    const names = [...new Set(calls.text)]
    const dash = calls.dash
    calls.arcs = []
    settings.reduce = true
    refreshSettings()
    const data = () => document.getElementById('trace').toDataURL()
    window.frame(100)
    const first = data()
    window.frame(500)
    return { level: y.map((v) => +((v - base) / (top - base)).toFixed(3)), names, dash, still: first === data(), beads: calls.arcs.length }
  })
  const ease = (x) => +(x * x * (3 - 2 * x)).toFixed(3)
  assert.deepEqual(r.level, [0, ease(0.25), 0.5, ease(0.75), 1, 1, 1, 0.5])
  assert.deepEqual(r.names, ['Settle', 'In', 'Hold', 'Out', 'Pause'])
  assert.ok(r.dash > 0)
  assert.deepEqual([r.still, r.beads], [true, 0])
})
test('wave labels stay readable over both landscapes', async (t) => {
  for (const theme of ['light', 'dark']) {
    const p = await returning(t)
    await p.evaluate((v) => localStorage.setItem('preferences', JSON.stringify({ theme: v })), theme)
    await p.reload()
    await p.evaluate('(' + boxAt + ')("wave")')
    await p.evaluate(() => { window.frame(6000) })
    const ratio = await p.evaluate(async (light) => {
      const el = document.getElementById('trace'), box = el.getBoundingClientRect()
      const image = new Image()
      image.src = getComputedStyle(document.getElementById('landscape')).backgroundImage.slice(5, -2)
      await image.decode()
      const wide = innerWidth / innerHeight <= 1 ? 1.5 : 1
      const c = Object.assign(document.createElement('canvas'), { width: innerWidth, height: innerHeight }).getContext('2d')
      c.drawImage(image, (innerWidth - innerWidth * wide) / 2, 0, innerWidth * wide, innerHeight)
      const lum = (rgb) => rgb.map((v) => ((v /= 255) <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4)).reduce((n, v, i) => n + v * [0.2126, 0.7152, 0.0722][i], 0)
      const d = c.getImageData(0, box.top + box.height * 0.8 + 13, innerWidth, 14).data
      const inks = light ? [[51, 67, 87], [116, 58, 16]] : [[213, 218, 224], [255, 202, 127]]
      const edge = light ? [251, 245, 234] : [11, 20, 31]
      const all = []
      for (let i = 0; i < d.length; i += 4) for (const ink of inks) {
        const a = lum(ink), b = lum(edge.map((v, k) => 0.8 * v + 0.2 * d[i + k]))
        all.push((Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05))
      }
      return all.sort((a, b) => a - b)[Math.floor(all.length * 0.05)]
    }, theme === 'light')
    assert.ok(ratio >= 4.5, theme + ' ' + ratio)
  }
})
test('Orb has an icon and takes the chosen colour without leaving the view', async (t) => {
  const p = await returning(t)
  const r = await p.evaluate(() => {
    const el = (id) => document.getElementById(id)
    document.querySelector('[data-tab=sanctuary]').click()
    el('orbView').click()
    el('colourButton').click()
    document.querySelector('[data-tone=Violet]').click()
    return [el('orbView').querySelector('use').getAttribute('href'), el('orbView').getAttribute('aria-pressed'), el('silk').style.filter !== '' && el('silk').style.filter === el('bloom').style.filter]
  })
  assert.deepEqual(r, ['#orbIcon', 'true', true])
})
test('own rhythms take all four phases, warn calmly without blocking, and cap long hold sessions', async (t) => {
  const p = await open(t)
  const r = await p.evaluate(() => {
    const el = (id) => document.getElementById(id)
    el('adjust').click()
    const inputs = [...document.querySelectorAll('#sliders input')]
    const set = (i, v) => { inputs[i].value = v; inputs[i].dispatchEvent(new Event('input')) }
    const out = [inputs.map((i) => [i.min, i.max, i.step].join()), el('advice').textContent]
    el('target').value = 99
    el('target').dispatchEvent(new Event('change'))
    set(1, 4)
    out.push(el('advice').textContent, el('target').value)
    set(3, 2.5)
    el('unit').click()
    out.push(el('target').value, el('apply').disabled)
    set(1, 0); set(3, 0); set(0, 1); set(2, 1)
    out.push(el('advice').textContent)
    set(1, 2)
    el('apply').click()
    return [...out, JSON.parse(localStorage.rhythm)]
  })
  assert.deepEqual(r[0], ['1,12,0.5', '0,12,0.5', '1,16,0.5', '0,10,0.5'])
  assert.equal(r[1], '')
  assert.match(r[2], /never strain/i)
  assert.deepEqual(r.slice(3, 6), ['60', '30', false])
  assert.match(r[6], /light-headed/)
  assert.deepEqual(r[7], { id: -1, pattern: [1, 2, 1, 0], target: 30, mode: 'minutes' })
})
test('Step Down eases a running Studio or Explore session, keeps its time and still completes', async (t) => {
  const p = await open(t)
  const r = await p.evaluate(() => {
    const el = (id) => document.getElementById(id)
    localStorage.sessions = '[]'
    const out = []
    el('picker').click()
    document.querySelectorAll('#choices button')[6].click()
    el('toggle').click()
    el('readyTechnique').click()
    out.push(el('stepDown').hidden, el('letGo').hidden)
    window.frame(700); window.frame(8000)
    out.push(el('phase').textContent)
    el('stepDown').click()
    out.push(el('phase').textContent, el('number').textContent, el('stepDown').hidden, el('description').textContent)
    window.frame(4000)
    out.push(el('phase').textContent + el('number').textContent)
    window.frame(700)
    el('stepDown').click()
    window.frame(4100)
    out.push(el('description').textContent, el('stepDown').hidden, el('letGo').hidden)
    for (let i = 0; i < 40; i++) window.frame(1000)
    out.push(el('sheet').open, JSON.parse(localStorage.sessions)[0].rhythm)
    el('done').click()
    out.push(JSON.parse(localStorage.rhythm).pattern)
    return out
  })
  assert.deepEqual(r, [false, false, 'Hold', 'Breathe', '', true, '4s in · 4s out', 'Inhale4', '3s in · 3s out', true, false, true, '4 · 7 · 8 · stepped down', [4, 7, 8, 0]])
  const entry = await p.evaluate(() => {
    const el = (id) => document.getElementById(id)
    document.querySelector('[data-tab=explore]').click()
    document.querySelector('[data-entry=chandra-bhedi]').click()
    el('beginPlan').click()
    window.frame(5700)
    const before = el('phase').textContent
    el('stepDown').click()
    window.frame(4000)
    const after = el('phase').textContent
    window.frame(3000)
    const out = el('phase').textContent
    for (let i = 0; i < 120; i++) window.frame(1000)
    return [before, after, out, JSON.parse(localStorage.sessions)[0]]
  })
  assert.deepEqual(entry.slice(0, 3), ['Inhale left', 'Inhale left', 'Exhale right'])
  assert.equal(entry[3].practice, 'chandra-bhedi')
  assert.equal(entry[3].length, 120)
})
test('saved rhythms can be named, begun, favourited, edited, duplicated and deleted as plain text', async (t) => {
  const p = await open(t)
  const evil = '<img src=x onerror=alert(1)>'
  await p.evaluate((name) => {
    const el = (id) => document.getElementById(id)
    el('adjust').click()
    const hold = document.querySelectorAll('#sliders input')[1]
    hold.value = 2
    hold.dispatchEvent(new Event('input'))
    el('keepRhythm').click()
    el('storeRhythm').click()
    if (!el('sheet').open) throw new Error('empty name saved')
    el('rhythmName').value = name
    document.querySelector('[data-tag=Sleep]').click()
    el('storeRhythm').click()
  }, evil)
  const stored = () => p.evaluate(() => JSON.parse(localStorage.savedRhythms))
  assert.deepEqual((await stored()).map((r) => [r.name, r.tag, r.pattern.join()]), [[evil, 'Sleep', '4,2,4,0']])
  assert.equal(await p.locator('#savedStrip button').innerText(), evil)
  assert.equal(await p.locator('#savedStrip img, #explore img[src=x]').count(), 0)
  const r = await p.evaluate(() => {
    const el = (id) => document.getElementById(id)
    const saved = () => JSON.parse(localStorage.savedRhythms)
    const out = []
    document.querySelector('[data-launch]').click()
    out.push(el('name').textContent === saved()[0].name, el('phase').textContent, JSON.parse(localStorage.rhythm).pattern)
    for (let i = 0; i < 101; i++) window.frame(1000)
    out.push(el('doneLine').textContent.endsWith('· 10 cycles · 1:40'), JSON.parse(localStorage.sessions)[0].name === saved()[0].name)
    el('dismiss').click()
    el('adjust').click()
    document.querySelector('[data-tab=explore]').click()
    el('showTechniques').click()
    const show = (c) => {
      document.querySelector(`[data-category=${c}]`).click()
      return [...document.querySelectorAll('#techniques [data-entry],#techniques [data-saved]')].filter((b) => b.offsetWidth).length
    }
    out.push(show('Saved'), show('Focus') > 3, show('Sleep') > 2)
    show('Saved')
    const manage = () => document.querySelector('[data-saved]').click()
    manage()
    el('pinSaved').click()
    manage()
    el('copySaved').click()
    out.push(saved().map((r) => [r.pinned, r.name.length]))
    manage()
    el('editSaved').click()
    el('keepRhythm').click()
    el('rhythmName').value = 'Dusk'
    el('storeRhythm').click()
    out.push(saved().map((r) => r.name)[0], el('keepRhythm').textContent)
    document.querySelector('[data-tab=practice]').click()
    out.push([...document.querySelectorAll('#favourites button')].map((b) => b.textContent))
    document.querySelector('[data-tab=explore]').click()
    el('showTechniques').click()
    manage()
    el('deleteSaved').click()
    out.push(saved().length)
    el('deleteSaved').click()
    out.push(saved().length)
    return out
  })
  assert.equal(await p.locator('#history img').count(), 0)
  assert.deepEqual(r, [true, 'Inhale', [4, 2, 4, 0], true, true, 1, true, true, [[true, 28], [false, 33]], 'Dusk', 'Save to my rhythms', ['Dusk'], 2, 1])
})
test('damaged, denied and reset storage all leave saved rhythms usable', async (t) => {
  const p = await open(t)
  await p.evaluate(() => (localStorage.savedRhythms = '[{"key":"a","name":"x","id":-1,"pattern":[4,99,4,0],"target":4,"mode":"cycles"},7]'))
  await p.reload()
  await p.evaluate(() => document.getElementById('adjust').click())
  assert.equal(await p.locator('#savedStrip button').count(), 0)
  const save = (q) => q.evaluate(() => {
    const el = (id) => document.getElementById(id)
    if (!document.querySelector('#studio:not([hidden])')) el('adjust').click()
    el('keepRhythm').click()
    el('rhythmName').value = 'Kept'
    el('storeRhythm').click()
    return [document.querySelectorAll('#savedStrip button').length, el('message').textContent]
  })
  assert.deepEqual(await save(p), [1, ''])
  await p.evaluate(() => { for (const id of ['settings', 'reset', 'confirmReset']) document.getElementById(id).click() })
  assert.equal(await p.evaluate(() => localStorage.getItem('savedRhythms')), null)
  const q = await open(t, { denyStorage: true })
  await q.evaluate(() => {
    document.getElementById('browse').click()
    document.querySelector('[data-character]').click()
    document.getElementById('keepCharacter').click()
    document.querySelector('[data-tab=sanctuary]').click()
  })
  const [count, message] = await save(q)
  assert.equal(count, 1)
  assert.match(message, /Storage/)
})
test('technique previews offer counts, body notes and one closed hand drawer that never blocks Begin', async (t) => {
  const p = await open(t)
  const r = await p.evaluate(() => {
    const el = (id) => document.getElementById(id)
    document.querySelector('[data-tab=explore]').click()
    document.querySelector('[data-entry=chandra-bhedi]').click()
    const out = [el('seat').open, el('seat').querySelectorAll('.mudra img').length, el('seat').querySelector('summary').textContent, el('seat').querySelector('.mudra strong').textContent]
    el('dismiss').click()
    document.querySelector('[data-entry=box]').click()
    document.querySelector('[data-pace="0"]').click()
    out.push(el('outline').textContent.includes('3 · 3 · 3 · 3'))
    el('noCounts').click()
    out.push(el('paces').hidden)
    el('noCounts').click()
    el('beginPlan').click()
    window.frame(5000)
    out.push(el('phase').textContent + el('number').textContent)
    el('adjust').click()
    document.querySelector('[data-entry=nada]').click()
    el('beginPlan').click()
    window.frame(9500)
    out.push(el('phase').textContent)
    el('adjust').click()
    el('guides').click()
    out.push(el('seatGuide').querySelectorAll('.mudra img').length)
    // Every breath belongs to one photo, and a tap opens it.
    out.push(el('seatGuide').querySelectorAll('[data-breath]').length === document.querySelectorAll('#techniques [data-entry]').length)
    el('seatGuide').querySelector('[data-breath=bhramari]').click()
    out.push(el('sheetTitle').textContent, el('seat').querySelector('summary').textContent)
    el('seat').querySelector('[data-breath=resonance]').click()
    out.push(el('sheetTitle').textContent)
    return out
  })
  assert.deepEqual(r, [false, 9, 'Hands · Viṣṇu Mudrā', 'Viṣṇu Mudrā', true, true, 'Inhale3', 'Chant A', 9, true, 'Bhrāmarī', 'Hands · Yoni Mudrā', 'Resonance'])
})
test('hand photos load offline and stay light', async (t) => {
  const p = await open(t)
  const sizes = await p.evaluate(async () => {
    document.querySelector('[data-tab=explore]').click()
    document.querySelector('[data-entry=chandra-bhedi]').click()
    document.getElementById('seat').open = true
    const all = [...document.querySelectorAll('#seat .mudra img')]
    for (const img of all) img.loading = 'eager'
    await Promise.all(all.map((img) => img.decode()))
    return all.map((img) => [img.naturalWidth, img.naturalHeight, !!img.alt].join())
  })
  assert.deepEqual([...new Set(sizes)], ['640,480,true'])
})
test('techniques show no fixed length, and the chosen one is adjustable and remembered', async (t) => {
  const p = await open(t)
  const visit = () => p.evaluate(() => {
    const el = (id) => document.getElementById(id)
    document.querySelector('[data-tab=explore]').click()
    el('showTechniques').click()
    const fixed = document.querySelectorAll('#techniques .duration').length
    document.querySelector('[data-entry=anulom-vilom]').click()
    return [fixed, el('length').value, el('beginPlan').textContent]
  })
  assert.deepEqual(await visit(), [0, '2', 'Begin · 2:00'])
  const r = await p.evaluate(() => {
    const el = (id) => document.getElementById(id)
    el('length').value = 11
    el('length').dispatchEvent(new Event('input'))
    const label = el('beginPlan').textContent
    el('beginPlan').click()
    for (let i = 0; i < 660; i++) window.frame(1000)
    return [label, JSON.parse(localStorage.sessions)[0].length]
  })
  assert.deepEqual(r, ['Begin · 11:00', 660])
  await p.reload()
  assert.deepEqual(await visit(), [0, '11', 'Begin · 11:00'])
  await p.evaluate(() => (localStorage.preferences = JSON.stringify({ lengths: { 'anulom-vilom': 9999, x: 3 } })))
  await p.reload()
  assert.equal((await visit())[1], '2')
})
test('dials follow a finger, click once for every step and never move on their own', async (t) => {
  const p = await open(t)
  await p.evaluate(() => {
    document.getElementById('adjust').click()
    window.pulses = []
  })
  const state = () => p.evaluate(() => {
    const [input] = document.querySelectorAll('#sliders input')
    return [input.value, input.closest('.row').querySelector('output').textContent, Math.round(input.nextElementSibling.scrollLeft)]
  })
  assert.deepEqual(await state(), ['4', '4', 60])
  const box = await p.locator('#sliders .scale').first().boundingBox()
  const y = box.y + box.height / 2
  await p.mouse.move(box.x + 100, y)
  await p.mouse.down()
  for (let i = 1; i <= 10; i++) await p.mouse.move(box.x + 100 - i * 4, y)
  await p.mouse.up()
  await p.waitForTimeout(500)
  assert.deepEqual(await state(), ['6', '6', 100])
  const pulses = await p.evaluate(() => window.pulses.filter(Boolean).map((x) => x[0]))
  assert.equal(pulses.length, 4)
  assert.ok(pulses[1] > pulses[0], 'whole seconds feel firmer')
  await p.evaluate(() => {
    window.pulses = []
    const [input] = document.querySelectorAll('#sliders input')
    input.value = 9
    input.dispatchEvent(new Event('input'))
  })
  await p.waitForTimeout(200)
  assert.deepEqual(await state(), ['9', '9', 160])
  assert.deepEqual(await p.evaluate(() => window.pulses.filter(Boolean)), [])
})
test('the tab highlight glides to the chosen tab, and reduced motion places it at once', async (t) => {
  const p = await open(t)
  const go = (reduce) => p.evaluate(async (reduce) => {
    if (reduce) document.getElementById('reduce').click()
    const nav = document.querySelector('nav')
    document.querySelector(reduce ? '[data-tab=practice]' : '[data-tab=explore]').click()
    await new Promise((r) => setTimeout(r, 40))
    const blob = nav.querySelector('.blob')
    const moving = blob.getAnimations().length
    for (const a of blob.getAnimations()) a.finish()
    const a = blob.getBoundingClientRect(), b = nav.querySelector('[aria-current]').getBoundingClientRect()
    return [moving, Math.abs(a.left - b.left) < 1, Math.abs(a.width - b.width) < 1]
  }, reduce)
  assert.deepEqual(await go(false), [1, true, true])
  assert.deepEqual(await go(true), [0, true, true])
})
test('a deeper lesson is chosen each time, warns first, and Hold-free mode removes every hold', async (t) => {
  const p = await open(t)
  const r = await p.evaluate(() => {
    const el = (id) => document.getElementById(id)
    const out = []
    document.querySelector('[data-tab=practice]').click()
    out.push(document.querySelector('.facts').textContent.includes('3 · 6'))
    el('planOptions').click()
    out.push(el('deeper').checked, el('holdNote').hidden, el('outline').textContent.includes('3s in · 6s out'))
    el('deeper').click()
    out.push(el('holdNote').hidden, el('outline').textContent.includes('3 · 2 · 6'))
    el('beginPlan').click()
    window.frame(5000)
    window.frame(3100)
    out.push(el('phase').textContent)
    el('stepDown').click()
    window.frame(4000)
    window.frame(3100)
    out.push(el('phase').textContent)
    el('adjust').click()
    el('planOptions').click()
    out.push(el('deeper').checked)
    el('dismiss').click()
    el('settings').click()
    el('holdFree').click()
    el('dismiss').click()
    el('planOptions').click()
    out.push(!!el('deeper'))
    el('dismiss').click()
    document.querySelector('[data-tab=sanctuary]').click()
    el('picker').click()
    document.querySelectorAll('#choices button')[5].click()
    out.push(el('summary').textContent)
    el('toggle').click()
    el('readyTechnique')?.click()
    window.frame(4100)
    out.push(el('phase').textContent, JSON.parse(localStorage.preferences).holdFree, JSON.parse(localStorage.rhythm).pattern)
    return out
  })
  assert.deepEqual(r, [true, false, true, true, false, true, 'Hold', 'Exhale', false, false, '4s · 4s4 cycles0:32', 'Exhale', true, [4, 4, 4, 4]])
})
test('discovery shows each new name, its meaning and its own counts, and says the characters are original', async (t) => {
  const p = await open(t, { fresh: true })
  await p.evaluate(() => document.getElementById('browse').click())
  const cards = await p.locator('[data-character]').allInnerTexts()
  assert.equal(new Set(cards.map((c) => c.match(/[\d.]+ · [\d.]+/)?.[0])).size, 6)
  assert.match(cards[0], /Agni\s+The Night Fire/)
  await p.evaluate(() => { document.querySelector('[data-character="0"]').click(); document.getElementById('previewWeeks').click() })
  assert.match(await p.locator('#details').innerText(), /fire/i)
  assert.match(await p.locator('#details').innerText(), /original to Prāṇātma/)
})
const cycleDone = (extra = {}) => ({
  version: 3,
  character: 'spark',
  paced: true,
  minutes: 5,
  lessons: Array.from({ length: 21 }, (_, i) => '2025-01-' + String(i + 1).padStart(2, '0')),
  ...extra,
})
test('a repeated path breathes a little longer, and the first rhythm stays one tap away and is remembered', async (t) => {
  const p = await returning(t, cycleDone())
  const r = await p.evaluate(() => {
    const el = (id) => document.getElementById(id)
    const out = []
    el('nextPath').click()
    document.querySelector('[data-way="first"]').click()
    out.push(el('details').textContent.includes('3.5 · 7'))
    el('walk').click()
    const path = JSON.parse(localStorage.path)
    out.push(path.completed.map((c) => [c.cycle, c.character]), el('changeDirection').textContent)
    el('planOptions').click()
    out.push(el('outline').textContent.includes('3.5s in · 7s out'), el('deeper').checked)
    document.querySelector('[data-pace="1"]').click()
    out.push(el('outline').textContent.includes('3s in · 6s out'))
    el('dismiss').click()
    out.push(document.querySelector('.facts .ratio').textContent)
    el('planOptions').click()
    out.push(document.querySelector('[data-pace="1"]').getAttribute('aria-pressed'))
    return out
  })
  assert.deepEqual(r, [true, [[1, 'spark']], 'Cycle 2 · Day 1 of 21 · Agni', true, false, true, '3 · 6', 'true'])
})
test('a travel pause keeps the place, quiets reminders and ends when someone returns', async (t) => {
  const p = await returning(t, { version: 3, character: 'giant', lessons: ['2025-01-01', '2025-01-02'] })
  const r = await p.evaluate(() => {
    const el = (id) => document.getElementById(id)
    const out = []
    window.told = []
    window.Android = { ...window.Android, setReturn: (...a) => window.told.push(a) }
    el('schedule').click()
    document.querySelector('[data-anchor=tea]').click()
    el('restDays').value = 5
    el('restDays').dispatchEvent(new Event('input'))
    out.push(el('restDaysTime').textContent.startsWith('5 days'))
    el('saveRitual').click()
    out.push(window.told.at(-1), /Resting until/.test(el('today').textContent), /shields? and place are safe/.test(el('today').textContent), !!el('planOptions'))
    el('endRest').click()
    out.push(window.told.at(-1), JSON.parse(localStorage.path).rest, JSON.parse(localStorage.path).lessons.length)
    out.push(JSON.parse(localStorage.path).anchor === 'tea')
    return out
  })
  assert.deepEqual(r, [true, [1, 5], true, true, true, [1, 0], null, 2, true])
})
test('the shelf shows what is ahead, adds a crown for each cycle and shares no private words', async (t) => {
  const p = await returning(t, cycleDone({
    lessons: ['2025-03-01', '2025-03-02'],
    advanced: [...cycleDone().lessons, '2025-03-01', '2025-03-02'],
    completed: [{ cycle: 1, character: 'giant', on: '2025-02-20' }],
  }))
  const r = await p.evaluate(() => {
    const el = (id) => document.getElementById(id)
    el('showShelf').click()
    const crowned = (day) => decodeURIComponent(document.querySelector(`[data-shield="${day}"] img`).src).includes('laurel')
    return [document.querySelectorAll('[data-shield]:enabled').length, crowned(1), crowned(2), crowned(3), el('details').textContent.includes('Cycle 2')]
  })
  assert.deepEqual(r, [21, true, true, false, true])
  const first = await returning(t, { version: 3, character: 'spark', lessons: ['2025-01-01', '2025-01-02'] })
  await first.evaluate(() => document.getElementById('showShelf').click())
  const locked = first.locator('[data-shield="5"]')
  assert.match(await locked.innerText(), /Seed\s+3 practices away/)
  assert.ok(await locked.isDisabled())
})
test('a new award arrives in three calm stages, and reduced motion shows it at once', async (t) => {
  for (const reduce of [false, true]) {
    const p = await returning(t, { version: 3, character: 'spark', lessons: ['2025-01-01'] })
    if (reduce) await p.emulateMedia({ reducedMotion: 'reduce' })
    const r = await p.evaluate(() => {
      const seen = []
      const original = shimmer
      shimmer = (name) => { seen.push(name); return original(name) }
      shelf.reveal(1, true)
      const fresh = document.querySelector('.award').classList.contains('ceremony')
      const moving = document.querySelector('.award').getAnimations({ subtree: true }).length
      shelf.reveal(1)
      return [fresh, moving > 0, seen.join(), document.querySelector('.award').classList.contains('ceremony')]
    })
    assert.deepEqual(r, [true, !reduce, 'award', false])
  }
})
test('leaving a lesson early is met kindly and keeps its place', async (t) => {
  const p = await returning(t)
  const r = await p.evaluate(() => {
    const el = (id) => document.getElementById(id)
    el('planOptions').click()
    el('beginPlan').click()
    window.frame(20000)
    el('adjust').click()
    return [el('message').textContent, document.querySelector('.jewel').classList.contains('resting')]
  })
  assert.match(r[0], /place is kept/)
  assert.equal(r[1], true)
})

const seeded = (p, rows) => p.evaluate((rows) => {
  localStorage.sessions = JSON.stringify(rows.map(([daysAgo, hour, extra]) => {
    const d = new Date()
    d.setDate(d.getDate() - daysAgo)
    d.setHours(hour, 0, 0, 0)
    return { id: -1, time: +d, length: 300, practice: 'long-exhale', source: 'Explore', ...extra }
  }))
}, rows)
test('Journey tells an honest story, keeps feelings private and writes a Sunday letter', async (t) => {
  const p = await returning(t)
  await p.evaluate(() => document.getElementById('showHistory').click())
  assert.match(await p.locator('#story').innerText(), /first quiet minute is waiting/)
  assert.equal(await p.locator('#openLetter, #insight, #story [data-share]').count(), 0)
  await seeded(p, [[8, 9, { breaths: 25, feeling: 'Calmer', note: 'a private worry' }], [8, 8, { breaths: 30, name: 'After the divorce' }], [9, 9, {}]])
  await p.reload()
  await p.evaluate(() => document.getElementById('showHistory').click())
  const story = await p.locator('#story').innerText()
  assert.match(story, /15 minutes of stillness/)
  assert.match(story, /55 calm breaths/)
  assert.match(story, /settle around/)
  assert.doesNotMatch(story, /private worry|divorce|streak|missed|broken/i)
  assert.equal(await p.locator('.calm i').count(), 28)
  await p.evaluate(() => document.querySelector('[data-insight=feelings]').click())
  assert.match(await p.locator('#bars').innerText(), /Calmer[\s\S]*Only you can see this/)
  await p.evaluate(() => document.getElementById('openLetter').click())
  assert.match(await p.locator('.letter').innerText(), /With care/)
  assert.ok(await p.evaluate(() => localStorage.letterRead))
  await p.evaluate(() => { document.getElementById('dismiss').click(); document.getElementById('openShelf').click() })
  assert.equal(await p.locator('.shelf').count(), 1)
})
test('a counted session saves its breaths, and letting go of the count claims none', async (t) => {
  const p = await returning(t)
  const saved = await p.evaluate(() => {
    const click = (id) => document.getElementById(id).click()
    click('planOptions'); click('minute1'); click('beginPlan')
    window.frame(60000)
    click('dismiss')
    click('planDay')
    window.frame(20000)
    click('letGo')
    window.frame(300000)
    return JSON.parse(localStorage.sessions).map((r) => r.breaths)
  })
  assert.equal(saved[0], undefined)
  assert.ok(saved[1] > 2 && saved[1] < 20, String(saved[1]))
})
test('Today offers the usual practice at its hour and starts it in one tap', async (t) => {
  const p = await returning(t)
  const hour = await p.evaluate(() => new Date().getHours())
  await seeded(p, [[1, hour, {}], [2, hour, {}], [3, hour, {}]])
  await p.reload()
  assert.equal(await p.locator('#breatheHere').count(), 0)
  assert.match(await p.locator('#usual').innerText(), /^Your \d+ [AP]M breath$/)
  await p.evaluate(() => document.getElementById('usual').click())
  assert.equal(await p.locator('#visual').evaluate((el) => el.classList.contains('active')), true)
})
test('history exports as JSON through Android and only after a clear choice', async (t) => {
  const p = await returning(t)
  await seeded(p, [[1, 9, { note: 'mine' }]])
  await p.reload()
  const [before, file] = await p.evaluate(() => {
    const files = []
    window.Android = { saveHistory: (json) => files.push(json) }
    document.getElementById('exportHistory').click()
    const before = files.length
    document.getElementById('saveHistory').click()
    return [before, files[0]]
  })
  assert.equal(before, 0)
  const data = JSON.parse(file)
  assert.equal(data.sessions[0].note, 'mine')
  assert.equal(data.path.character, 'spark')
  assert.equal(data.path.receipts, undefined)
})
test('Begin on Today starts at once, options stay beside it, and the hour offers a practice', async (t) => {
  const p = await returning(t, { start: [2, 4] })
  await hour(p, 13)
  await p.reload()
  const r = await p.evaluate(() => {
    const click = (id) => document.getElementById(id).click()
    const text = (id) => document.getElementById(id).textContent
    const today = [document.querySelector('.facts .ratio').textContent, text('breatheHere')]
    click('planOptions')
    const paces = [...document.querySelectorAll('[data-pace]')].map((b) => b.textContent)
    document.querySelectorAll('[data-pace]')[1].click()
    const full = JSON.parse(localStorage.path).start
    document.querySelectorAll('[data-pace]')[0].click()
    const back = JSON.parse(localStorage.path).start
    click('dismiss')
    click('planDay')
    window.frame(6000)
    const running = [text('phase'), document.getElementById('sheet').open]
    click('hideCount')
    const hidden = [getComputedStyle(document.getElementById('number')).visibility, getComputedStyle(document.getElementById('phase')).visibility, text('hideCount')]
    click('adjust')
    return [today, paces, full, back, running, hidden, JSON.parse(localStorage.preferences).hideCount]
  })
  assert.deepEqual(r, [['2 · 4.5', 'Midday reset'], ['2 · 4.5', '3 · 6'], null, [2, 4], ['Inhale', false], ['hidden', 'visible', 'Show count'], true])
})

// Counts what the page would play, without needing a real sound card.
const deck = () => {
  const log = (window.deck = { loops: 0, stops: 0, gains: [], clips: [] })
  const param = () => ({ value: 0, setValueAtTime() {}, linearRampToValueAtTime() {}, exponentialRampToValueAtTime() {}, setTargetAtTime(v) { log.gains.push(v) } })
  const node = (extra = {}) => ({ context: null, connect: (next) => next, gain: param(), frequency: param(), pan: param(), start() {}, stop() {}, ...extra })
  window.AudioContext = class {
    currentTime = 0
    state = 'running'
    sampleRate = 8000
    createGain() { return node() }
    createStereoPanner() { return node() }
    createOscillator() { return node() }
    createBiquadFilter() { return node() }
    createConvolver() { return node() }
    createBuffer(n, length) { return { getChannelData: () => new Float32Array(length), copyToChannel() {} } }
    createBufferSource() { return node({ start() { log.loops++ }, stop() { log.stops++ } }) }
  }
  window.Audio = class {
    constructor(src) { log.clips.push(src) }
    play() { return Promise.resolve() }
    pause() {}
  }
}
test('the background follows a session: it starts, opens and settles, and stops for a pause, mute or quiet', async (t) => {
  const p = await returning(t, undefined, deck)
  const r = await p.evaluate(async () => {
    const el = (id) => document.getElementById(id)
    const wait = (ms) => new Promise((done) => setTimeout(done, ms))
    const out = []
    el('planDay').click()
    await wait(900)
    // The tanpura and this character's hearth are made in small pieces, so a slow machine may need longer.
    for (let i = 0; i < 80 && window.deck.loops < 2; i++) await wait(100)
    // Every day of a path opens with its own line.
    out.push([bed.playing(), window.deck.loops, window.deck.clips.slice(0, 2)])
    window.deck.gains.length = 0
    window.frame(5100)
    const opens = window.deck.gains.includes(1)
    window.deck.gains.length = 0
    window.frame(4100)
    out.push([opens, window.deck.gains.some((v) => v > 0.3 && v < 0.45)])
    el('toggle').click()
    out.push([bed.playing(), window.deck.stops])
    el('toggle').click()
    out.push(bed.playing())
    el('audio').click()
    out.push(bed.playing())
    el('audio').click()
    out.push(bed.playing())
    el('adjust').click()
    return out
  })
  assert.deepEqual(r, [[true, 2, ['sounds/bowl.opus', 'voice/spark_2.opus']], [true, true], [false, 2], true, false, true])
})
test('sound choices are three calm layers, survive a restart and never play in quiet practice', async (t) => {
  const p = await returning(t, undefined, deck)
  const r = await p.evaluate(async () => {
    const el = (id) => document.getElementById(id)
    const pick = (id, value) => { el(id).value = value; el(id).oninput({ target: el(id) }) }
    el('settings').click()
    el('soundPage').click()
    pick('bed', 'rain')
    pick('blend', 'tanpura')
    pick('voice', 'every')
    pick('tradition', 'yogic')
    pick('sound', 'Silent')
    el('om').click()
    const both = bed.recipes().length
    pick('bed', 'tanpura')
    const once = [bed.recipes().length, el('blend').value]
    el('soundCredits').click()
    const credits = el('details').textContent
    el('dismiss').click()
    el('quiet').click()
    el('planDay').click()
    const silent = bed.playing()
    return [both, once, /Garuda1982.*CC0 1\.0.*freesound/.test(credits), silent, JSON.parse(localStorage.preferences)]
  })
  assert.deepEqual(r.slice(0, 4), [2, [1, ''], true, false])
  const saved = r[4]
  assert.deepEqual([saved.bed, saved.voice, saved.tradition, saved.sound, saved.om], ['tanpura', 'every', 'yogic', 'Silent', true])
  await p.addInitScript(() => localStorage.setItem('preferences', JSON.stringify({ bed: 'constructor', voice: 7, tradition: '<b>', depth: 400 })))
  await p.reload()
  assert.deepEqual(await p.evaluate(() => [settings.bed, settings.voice, settings.tradition, settings.depth]), ['auto', 'fade', 'calm', 55])
})
test('the phone receives the background, its breathing and only recordings that exist', async (t) => {
  const p = await returning(t, undefined, handset)
  const lines = await p.evaluate(() => {
    settings.om = true
    document.getElementById('planDay').click()
    return window.phone.calls.at(-1).cues.split('\n').map((l) => l.split('|'))
  })
  assert.equal(lines.filter(([, k]) => k === 'd').length, 1)
  const clips = [...new Set(lines.filter(([, k]) => k === 'v').map(([, , v]) => v))]
  // The day’s own line, two guided rounds, a word that the voice steps back, and one before the last breath.
  assert.deepEqual(clips.filter((f) => f.startsWith('voice/')).sort(), ['exhale_1', 'exhale_2', 'fade_1', 'inhale_1', 'inhale_2', 'last_1', 'spark_2'].map((f) => 'voice/' + f + '.opus,1'))
  const own = await p.evaluate(() => {
    session.entry = { ...session.entry, day: 1, character: 'vessel' }
    return firstThought().clip
  })
  assert.equal(own, 'voice/open_vessel.opus', 'day one opens with the character’s own line')
  const swell = lines.filter(([, k]) => k === 'b').map(([at, , v]) => [Number(at), ...v.split(',').map(Number)])
  assert.ok(swell.length > 40)
  assert.deepEqual(swell.slice(2, 4), [[5000, 1, 3], [8000, 0.38, 6]])
  // Each breath is as long as its count, and waits for the word that is spoken over it.
  const airs = lines.filter(([, k]) => k === 'a').map(([at, , v]) => [Number(at), ...v.split(',').map(Number)])
  assert.deepEqual(airs.slice(0, 2).map((a) => a.slice(0, 4)), [[5000, 0, 3, 0], [8000, 2, 6, 0]])
  assert.ok(airs[0][4] > 1.5 && airs[0][4] < 3, 'hushed under the first word')
  assert.ok(airs.some((a) => a[4] === 0), 'clear once the voice has stepped back')
})
test('a hold is silent for the phone, and no line outlasts its breath', async (t) => {
  const p = await returning(t, undefined, handset)
  const r = await p.evaluate(() => {
    settings.voice = 'every'
    const cuesFor = (pattern) => {
      config = { id: -1, pattern, target: 8, mode: 'cycles' }
      plan = rhythmPlan(config)
      start()
      const lines = window.phone.calls.at(-1).cues.split('\n').map((l) => l.split('|'))
      const phases = plan.phases
      end()
      const late = lines.filter(([at, k, v]) => {
        if (k !== 'v' || !v.startsWith('voice/')) return false
        const step = phases.find((s) => s.start * 1000 <= at && s.end * 1000 > at)
        return sounds.ends(v.split(',')[0]) > step.end - at / 1000
      })
      const heard = lines.filter(([at, k]) => 'tnva'.includes(k) && phases.some((s) => s.kind % 2 && s.start * 1000 === Number(at)))
      // A bowl before a hold has faded by the time the hold begins.
      const spill = lines.filter(([at, k, v]) => k === 't' && phases.some((s) => s.kind % 2 && s.start * 1000 > at && s.start * 1000 - at <= 4000 && Number(at) + 1000 * Number(v.split(',')[3]) > s.start * 1000 + 1 && phases[phases.indexOf(s) - 1].start * 1000 === Number(at)))
      return [late.length, heard.length, spill.length, lines.filter(([, k]) => k === 'a').length, lines.filter(([, k, v]) => k === 'f' && /^(hold|pause)/.test(v)).length]
    }
    return [cuesFor([4, 4, 4, 4]), cuesFor([2, 2, 2.5, 1]), cuesFor([1, 0, 1.5, 0])]
  })
  assert.deepEqual(r, [[0, 0, 0, 16, 16], [0, 0, 0, 16, 16], [0, 0, 0, 16, 0]])
})
test('the breath is heard for exactly its count, differs in and out, and stays in step through a pause', async (t) => {
  const p = await returning(t, undefined, () => { window.AudioContext = class {} })
  // Draws the real sound of a session, with the frames of the page delivered along the way.
  const r = await p.evaluate(async () => {
    const RATE = 22050, LENGTH = 14, STEP = 0.05
    // The test page only hides the opening scene. Gone for good, its chime cannot ring under the breath.
    document.getElementById('arrival')?.remove()
    const off = new OfflineAudioContext(2, RATE * LENGTH, RATE)
    Object.defineProperty(off, 'state', { value: 'running' })
    context = off
    Object.assign(settings, { sound: 'Silent', depth: 0, voice: 'off', muted: false, volume: 100, bell: false })
    config = { id: -1, pattern: [3, 2, 4, 1], target: 3, mode: 'cycles' }
    plan = rhythmPlan(config)
    start()
    let wrong = null
    for (let at = STEP; at < LENGTH; at += STEP)
      off.suspend(at).then(() => {
        // Two seconds of pause in the middle of the breath out.
        const n = Math.round(at / STEP)
        try {
          if (n === 140 || n === 180) toggle()
          window.frame(STEP * 1000)
        } catch (err) { wrong ??= String(err.stack) }
        OfflineAudioContext.prototype.resume.call(off)
      })
    const sound = await off.startRendering()
    if (wrong) throw new Error(wrong)
    const data = sound.getChannelData(0)
    const level = [], bright = []
    for (let i = 0; i < LENGTH * 10; i++) {
      let sum = 0, turns = 0
      for (let k = i * RATE / 10 | 0; k < (i + 1) * RATE / 10; k++) { sum += data[k] ** 2; turns += data[k] * data[k + 1] < 0 ? 1 : 0 }
      level.push(Math.sqrt(sum / (RATE / 10)))
      bright.push(turns * 5)
    }
    return { level, bright }
  })
  const between = (list, a, b) => { const part = list.slice(a * 10, b * 10); return part.reduce((n, x) => n + x, 0) / part.length }
  const loud = between(r.level, 1, 2)
  assert.ok(loud > 0.01, 'the breath in is heard: ' + loud)
  assert.ok(between(r.level, 6, 7) > loud / 4, 'the breath out is heard')
  for (const [name, from, to] of [['hold', 3.1, 4.9], ['pause', 7.3, 8.9], ['hold after the breath out', 11.1, 11.9]])
    assert.ok(Math.max(...r.level.slice(from * 10, to * 10)) < loud / 200, name + ' is silent: ' + Math.max(...r.level.slice(from * 10, to * 10)) + ' beside ' + loud)
  assert.ok(between(r.level, 9.2, 10.2) > loud / 20, 'resuming picks the breath up where it was')
  assert.ok(between(r.level, 13, 14) > loud / 2, 'the next breath in comes on time')
  assert.ok(between(r.bright, 1, 2) > between(r.bright, 6, 7) * 1.5, 'in is brighter than out: ' + between(r.bright, 1, 2) + ' / ' + between(r.bright, 6, 7))
})
test('someone who had chosen no cue keeps a quiet breath, and everyone else hears it', async (t) => {
  const p = await returning(t)
  const seen = []
  for (const saved of [{ sound: 'Silent', volume: 30 }, { sound: 'Flute' }, { sound: 'Silent', breathSound: true }]) {
    await p.evaluate((s) => localStorage.setItem('preferences', JSON.stringify(s)), saved)
    await p.reload()
    seen.push(await p.evaluate(() => [settings.sound, settings.breathSound, document.getElementById('breathSound').checked]))
  }
  assert.deepEqual(seen, [['Silent', false, false], ['Flute', true, true], ['Silent', true, true]])
})
// A phone with Android's backup file behind it. `disk` outlives a reinstall, localStorage does not.
async function phone(t, disk, options = {}) {
  const p = await open(t, { fresh: true, ...options })
  await p.addInitScript((disk) => {
    window.disk = disk
    window.Android = { pulse: () => {}, keptProgress: () => window.disk, keepProgress: (json) => { window.disk = json } }
  }, disk)
  await p.evaluate(() => localStorage.clear())
  await p.reload()
  return p
}
const copyOf = (data) => JSON.stringify({ app: 'pranatma', format: 1, saved: 1767225600000, data: Object.fromEntries(Object.entries(data).map(([k, v]) => [k, JSON.stringify(v)])) })
const week = Array.from({ length: 7 }, (_, i) => '2026-01-0' + (i + 1))
const practised = { path: { version: 3, character: 'giant', paced: true, lessons: week, active: week, advanced: week }, sessions: week.map((day, i) => ({ id: 0, time: Date.parse(day) , length: 60 + i, note: i ? undefined : 'kept close' })), preferences: { volume: 21, holdFree: true } }

test('a new phone finds the copy Android put back, and an existing journey is never overwritten', async (t) => {
  const p = await phone(t, copyOf(practised))
  const back = await p.evaluate(() => [JSON.parse(localStorage.path).lessons.length, JSON.parse(localStorage.sessions).length, document.getElementById('discovery').open, document.getElementById('volume').value, document.getElementById('holdFree').checked, localStorage.introduced])
  assert.deepEqual(back, [7, 7, false, '21', true, undefined])
  await p.evaluate(() => localStorage.setItem('sessions', '[]'))
  await p.reload()
  assert.equal(await p.evaluate(() => localStorage.sessions), '[]')
  for (const bad of ['', '{}', '{"app":"pranatma"', copyOf({ preferences: { volume: 3 } })]) {
    const fresh = await phone(t, bad)
    assert.deepEqual(await fresh.evaluate(() => [document.getElementById('discovery').open, localStorage.path]), [true, undefined])
  }
})
test('the phone copy follows every change, empties when switched off, and reset leaves nothing to bring back', async (t) => {
  const p = await phone(t, copyOf(practised))
  const click = (id) => p.evaluate((id) => document.getElementById(id).click(), id)
  await p.waitForFunction(() => JSON.parse(window.disk).saved > 1767225600000, null, { polling: 50, timeout: 8000 })
  assert.equal(await p.evaluate(() => JSON.parse(JSON.parse(window.disk).data.sessions)[0].note), 'kept close')
  await click('keepSafe')
  assert.equal(await p.locator('#phoneBackup').isChecked(), true)
  await p.locator('#phoneBackup').click()
  assert.equal(await p.evaluate(() => window.disk), '{}')
  await p.evaluate(() => save('letterRead', 'x'))
  await p.waitForTimeout(1000)
  assert.equal(await p.evaluate(() => window.disk), '{}')
  await p.locator('#phoneBackup').click()
  assert.ok(await p.evaluate(() => JSON.parse(window.disk).data.path))
  await click('dismiss')
  await click('reset')
  await click('confirmReset')
  assert.equal(await p.evaluate((copy) => PranatmaFactory.vault.unpack(window.disk) === null && PranatmaFactory.vault.unpack(copy) !== null, copyOf(practised)), true)
})
test('a locked copy needs a good password, travels to an empty phone, and shows itself before replacing anything', async (t) => {
  const p = await phone(t, copyOf(practised))
  const click = (id) => p.evaluate((id) => document.getElementById(id).click(), id)
  const status = () => p.locator('#copyStatus').innerText()
  await p.evaluate(() => { Android.saveHistory = (file, locked) => { window.file = [file, locked] } })
  await click('keepSafe')
  await click('lockCopy')
  await click('saveCopy')
  assert.equal(await status(), 'Use 8 characters or more.')
  await p.fill('#newPassword', 'quiet river')
  await p.fill('#samePassword', 'quiet rivers')
  await click('saveCopy')
  assert.equal(await status(), 'The two passwords are different.')
  await p.fill('#samePassword', 'quiet river')
  await click('saveCopy')
  await p.waitForFunction(() => window.file, null, { polling: 50, timeout: 8000 })
  const [file, locked] = await p.evaluate(() => window.file)
  assert.equal(locked, true)
  assert.doesNotMatch(file, /kept close|giant/)
  assert.equal(await p.inputValue('#newPassword'), '')

  const next = await phone(t, '')
  await next.evaluate((file) => {
    window.restarts = 0
    Object.assign(Android, { restart: () => window.restarts++, openCopy: () => window.copyReady(), takeCopy: () => window.chosen })
    window.chosen = '{"sessions":[]}'
    document.getElementById('comeBack').click()
    document.getElementById('chooseCopy').click()
    window.first = document.getElementById('copyStatus').textContent
    window.chosen = file
    document.getElementById('chooseCopy').click()
  }, file)
  assert.match(await next.evaluate(() => window.first), /isn’t a locked copy/)
  await next.fill('#copyPassword', 'quiet lake')
  await next.click('#unlockCopy')
  await next.waitForFunction(() => /didn’t open it/.test(document.getElementById('copyStatus').textContent), null, { polling: 50, timeout: 8000 })
  await next.fill('#copyPassword', 'quiet river')
  await next.click('#unlockCopy')
  await next.waitForFunction(() => document.getElementById('useCopy'), null, { polling: 50, timeout: 8000 })
  assert.match(await next.locator('#details').innerText(), /7 sessions · 7 days practised/)
  assert.equal(await next.evaluate(() => localStorage.sessions), undefined)
  await next.click('#useCopy')
  await next.waitForFunction(() => window.restarts === 1, null, { polling: 50, timeout: 8000 })
  await next.reload()
  assert.deepEqual(await next.evaluate(() => [JSON.parse(localStorage.sessions).length, JSON.parse(localStorage.path).character, document.getElementById('discovery').open]), [7, 'giant', false])
})
test('a hostile copy cannot run anything, and a full phone keeps what it had', async (t) => {
  const evil = '<img src=x onerror="window.owned=1">'
  const p = await phone(t, copyOf({ path: { ...practised.path, anchor: evil, start: evil }, sessions: [{ id: 0, time: 5, length: 60, name: evil, note: evil, rhythm: evil, practice: evil, character: evil, feeling: evil, source: evil }], preferences: { tone: evil, view: evil, bed: evil, card: evil }, savedRhythms: [{ key: evil, name: evil, tag: evil, pattern: [4, 0, 4, 0] }], letterRead: evil, rhythm: { id: evil } }))
  for (const tab of ['practice', 'explore', 'sanctuary']) await p.evaluate((tab) => document.querySelector(`[data-tab=${tab}]`).click(), tab)
  await p.waitForTimeout(200)
  assert.deepEqual(await p.evaluate(() => [window.owned, document.querySelectorAll('img[src=x]').length]), [undefined, 0])
  const kept = await p.evaluate((copy) => {
    const before = JSON.stringify({ ...localStorage })
    const real = Storage.prototype.setItem
    let writes = 0
    Storage.prototype.setItem = function (key, value) {
      if (++writes === 2) throw new Error('full')
      return real.call(this, key, value)
    }
    const done = bring(PranatmaFactory.vault.unpack(copy))
    Storage.prototype.setItem = real
    const after = { ...localStorage }
    return [done, Object.entries(JSON.parse(before)).every(([k, v]) => after[k] === v)]
  }, copyOf(practised))
  assert.deepEqual(kept, [false, true])
})
test('an invite brings two phones to the same breath, and a late friend joins at the right place', async (t) => {
  const setup = async (offset) => {
    const p = await open(t)
    await p.evaluate((offset) => {
      // Each phone has its own running clock. Moving `skip` moves time for both the wall and the frames.
      const real = Date.now
      const base = Date.UTC(2026, 11, 30, 13, 7, 21) - real()
      window.skip = offset
      Date.now = () => real() + base + window.skip
      window.sent = []
      window.Android = { shareInvite: (text) => window.sent.push(text) }
      document.querySelector('[data-tab=explore]').click()
      document.getElementById('together').click()
    }, offset)
    return p
  }
  const click = (p, id) => p.evaluate((id) => document.getElementById(id).click(), id)
  const text = (p, id) => p.evaluate((id) => document.getElementById(id).textContent, id)
  const [host, guest] = [await setup(0), await setup(0)]
  await host.selectOption('#sharedPractice', 'resonance')
  await click(host, 'makeInvite')
  await click(host, 'sendInvite')
  const sent = await host.evaluate(() => window.sent[0])
  assert.match(sent, /^Breathe with me at .+, my time\. .+, 5 minutes\. In Prāṇātma, open Explore, tap Breathe together and type [0-9A-Z]{3} [0-9A-Z]{3}\. https:\/\/pranatma\.com\/$/)
  const code = sent.match(/type (\w{3} \w{3})/)[1]
  await guest.fill('#inviteCode', '000 000')
  assert.match(await text(guest, 'inviteStatus'), /doesn’t look right/)
  await guest.fill('#inviteCode', code.toLowerCase())
  for (const p of [host, guest]) {
    assert.match(await text(p, 'untilStart'), /^5:3\d$/)
    assert.equal(await p.evaluate(() => !!document.querySelector('#visual.active')), false)
  }
  // Leaving keeps the place on Explore. Coming back opens the same wait.
  await click(guest, 'dismiss')
  await guest.waitForFunction(() => / · /.test(document.getElementById('together').textContent), null, { polling: 50, timeout: 8000 })
  await click(guest, 'together')
  assert.match(await text(guest, 'untilStart'), /^5:3\d$/)
  // The host begins on time. The guest looks up one minute and ten seconds in.
  const begin = (p, seconds) => p.evaluate((s) => {
    window.skip += Date.UTC(2026, 11, 30, 13, 13) + s * 1000 - Date.now()
    document.dispatchEvent(new Event('visibilitychange'))
  }, seconds)
  await begin(host, 0)
  await begin(guest, 70)
  await host.evaluate(() => window.frame(70000))
  await guest.evaluate(() => window.frame(16))
  const now = (p) => p.evaluate(() => [document.getElementById('phase').textContent, document.getElementById('number').textContent, document.getElementById('skipStep').hidden, localStorage.getItem('meeting')])
  assert.deepEqual(await now(guest), await now(host))
  assert.equal((await now(host))[3], 'null')
  for (const p of [host, guest]) await p.evaluate(() => window.frame(300000))
  const [a, b] = [await host.evaluate(() => JSON.parse(localStorage.sessions)[0]), await guest.evaluate(() => JSON.parse(localStorage.sessions)[0])]
  // The start is read from the real clock, so it can land a millisecond late.
  assert.deepEqual([a.practice, Math.round(a.length)], ['resonance', 300])
  assert.ok(Math.abs(b.length - 230) < 2 && b.breaths < a.breaths, JSON.stringify([a, b]))
})
test('an invite that is nearly over is refused, a chosen time waits, and declining forgets it', async (t) => {
  const p = await open(t)
  const r = await p.evaluate(() => {
    const click = (id) => document.getElementById(id).click()
    const { together } = PranatmaFactory
    const minute = Math.floor(Date.now() / 60000)
    document.querySelector('[data-tab=explore]').click()
    click('together')
    const box = document.getElementById('inviteCode')
    box.value = together.invite({ practice: 'bhramari', minutes: 5, start: (minute - 4) * 60000 })
    box.oninput()
    const over = document.getElementById('inviteStatus').textContent
    document.querySelector('[data-wait="0"]').click()
    click('makeInvite')
    const still = !!document.getElementById('makeInvite')
    const at = new Date(Date.now() + 3 * 3600000)
    document.getElementById('sharedTime').value = String(at.getHours()).padStart(2, '0') + ':' + String(at.getMinutes()).padStart(2, '0')
    click('makeInvite')
    const kept = together.open(JSON.parse(localStorage.meeting), Date.now()).start - Date.now()
    click('leaveMeeting')
    return [over, still, kept > 2.9 * 3600000 && kept <= 3 * 3600000, localStorage.meeting]
  })
  assert.deepEqual(r, ['That practice is already ending. Make a new invite below.', true, true, 'null'])
})
test('very large letters never push sound or settings off a small screen', async (t) => {
  const p = await open(t)
  await p.setViewportSize({ width: 320, height: 568 })
  const r = await p.evaluate(async () => {
    const name = document.getElementById('identity')
    const seen = () => [name.classList.contains('slim'), document.getElementById('settings').getBoundingClientRect().right <= innerWidth, document.documentElement.scrollWidth <= innerWidth]
    fitName()
    const usual = seen()
    const big = document.createElement('style')
    big.textContent = '#identity:not(.slim) {font-size:52px}'
    document.head.append(big)
    fitName()
    return [usual, seen()]
  })
  assert.deepEqual(r, [[false, true, true], [true, true, true]])
})
test('the host greets a return, an empty shelf, a finished practice and the cup, and never joins the breath', async (t) => {
  const lines = (p) => p.evaluate(() => [...document.querySelectorAll('.host')].filter((el) => el.offsetParent).map((el) => el.textContent))
  const back = await returning(t, { version: 3, active: [ago(4)], lessons: [ago(4)], advanced: [ago(4)] })
  assert.deepEqual(await lines(back), ['Welcome back. One quiet breath is enough.'])
  const recent = await returning(t, { version: 3, active: [ago(2)], lessons: [ago(2)], advanced: [ago(2)] })
  assert.deepEqual(await lines(recent), [])
  // Practising outside the path counts as being here.
  await back.evaluate(() => { historyLog.unshift({ time: Date.now() - 864e5, length: 60 }); trail.home() })
  assert.deepEqual(await lines(back), [])
  await recent.evaluate(() => trail.beginNow('calm'))
  assert.equal(await recent.locator('#sanctuary .host, #sanctuary img[src="guru.webp"]').count(), 0)
  assert.deepEqual(await lines(recent), [])
  await recent.evaluate(() => window.frame(61000))
  assert.equal((await lines(recent)).length, 1)
  const fresh = await returning(t, { spark: null })
  await fresh.evaluate(() => shelf.show())
  assert.deepEqual(await lines(fresh), ['Your first shield is one practice away.'])
  const days = Array.from({ length: 21 }, (_, i) => ago(21 - i))
  const done = await returning(t, { version: 3, active: days, lessons: days, advanced: days })
  await done.evaluate(() => shelf.reveal(0))
  assert.match((await lines(done)).join(), /You came back for all twenty-one/)
  await done.evaluate(() => { sheet.close(); shelf.reveal(5) })
  assert.deepEqual(await lines(done), [])
})

const store = () => {
  window.asked = []
  window.Android = {
    pulse: () => {},
    shop(action) {
      if (action !== 'owned') window.asked.push(action)
      if (action === 'buy') window.bought = true
      if (action !== 'owned') setTimeout(() => window.shopNews(!!window.bought, '₹299.00', action === 'restore' && !window.bought ? 'empty' : ''), 0)
      return !!window.bought
    },
  }
}
test('a path starts free, asks once its free days are walked, and opens for good with one payment', async (t) => {
  const p = await returning(t, { character: 'giant', lessons: week, active: week, advanced: week, version: 3, paced: true })
  await p.evaluate(store)
  const click = (at) => p.evaluate((at) => document.querySelector(at).click(), at)
  const path = () => p.evaluate(() => JSON.parse(localStorage.path))
  await click('#showMap')
  await click('#allPaths')
  assert.equal(await p.locator('[data-way]').count(), 4)
  assert.match(await p.locator('[data-way="sleep"]').innerText(), /First 3 days free/)
  await click('[data-way="sleep"]')
  assert.match(await p.locator('#details').innerText(), /first 3 days are free/)
  await click('#walk')
  assert.deepEqual([(await path()).path, (await path()).lessons, (await path()).kept.first.length], ['sleep', [], 7])
  await p.evaluate((days) => {
    localStorage.path = JSON.stringify({ ...JSON.parse(localStorage.path), lessons: days.slice(0, 3) })
  }, week)
  await p.reload()
  await p.evaluate(store)
  await click('#planDay')
  const offer = await p.locator('#details').innerText()
  assert.match(offer, /free days of Sleep/)
  assert.match(offer, /For life is one payment and never renews/)
  assert.match(offer, /If a yearly plan ends, your history, shields, finished days, plans and flows all stay/)
  assert.doesNotMatch(offer, /today only|hurry|limited|last chance|% off|expires/i)
  assert.equal(await p.evaluate(() => !!session), false)
  await p.waitForFunction(() => document.getElementById('buyLife').textContent.includes('₹299.00'), null, { polling: 50, timeout: 5000 })
  await click('#restoreLife')
  await p.waitForFunction(() => /No purchase found/.test(document.getElementById('shopNote').textContent), null, { polling: 50, timeout: 5000 })
  await click('#notNow')
  // Saying no keeps everything: the first path is still where it was.
  await click('#showMap')
  await click('#allPaths')
  await click('[data-way="first"]')
  assert.match(await p.locator('#walk').innerText(), /Continue from day 8/)
  await click('#dismiss')
  await click('#showToday')
  await click('#planDay')
  await p.waitForFunction(() => !document.getElementById('buyLife').disabled, null, { polling: 50, timeout: 5000 })
  await click('#buyLife')
  await p.waitForFunction(() => !document.getElementById('sheet')?.open && !document.getElementById('buyLife')?.offsetParent, null, { polling: 50, timeout: 5000 })
  await click('#planDay')
  assert.equal(await p.evaluate(() => session?.entry?.path), 'sleep')
  assert.deepEqual(await p.evaluate(() => window.asked.filter((a) => a === 'buy')), ['buy'])
})
test('without Google Play every free path still works and the offer says where to buy', async (t) => {
  const p = await returning(t, { character: 'giant', version: 3, path: 'focus', paced: true, lessons: week.slice(0, 3), active: week, advanced: week })
  await p.evaluate(() => document.getElementById('planDay').click())
  assert.equal(await p.locator('#buyLife').isDisabled(), true)
  assert.match(await p.locator('#shopNote').innerText(), /Android app/)
})
test('the first breath can be felt before any question, and it sets the starting pace', async (t) => {
  const p = await open(t, { fresh: true })
  assert.match(await p.locator('#discovery').innerText(), /No account/)
  await p.evaluate(async () => {
    const ember = document.getElementById('ember')
    const hold = (type) => ember.dispatchEvent(new PointerEvent(type, { bubbles: true, pointerId: 1, button: 0, isPrimary: true }))
    hold('pointerdown')
    window.frame(3000)
    hold('pointerup')
  })
  assert.equal(await p.evaluate(() => document.getElementById('discovery').open), true)
  assert.equal(await p.evaluate(() => localStorage.sessions ? JSON.parse(localStorage.sessions).length : 0), 0)
})
test('recommended setup returns every choice in one tap and keeps the person’s path', async (t) => {
  const p = await returning(t, { character: 'giant', version: 3, paced: false, lessons: week, active: week, advanced: week })
  const r = await p.evaluate(() => {
    const el = (id) => document.getElementById(id)
    el('settings').click()
    el('soundPage').click()
    el('bed').value = 'rain'
    el('bed').oninput({ target: el('bed') })
    el('dismiss').click()
    el('settings').click()
    const before = el('advise').hidden
    el('advise').click()
    return [before, el('advise').hidden, settings.bed, settings.voice, JSON.parse(localStorage.path).paced, JSON.parse(localStorage.path).lessons.length]
  })
  assert.deepEqual(r, [false, true, 'auto', 'fade', false, 7], 'breathing at your own pace is part of the path, so it stays')
})
test('the other paths are mentioned once, after the first week, and tomorrow is asked about after day one', async (t) => {
  for (const [done, said, button] of [[0, false, 'goAhead'], [5, false, null], [6, true, 'morePaths'], [7, false, null]]) {
    const p = await returning(t, { character: 'giant', version: 3, paced: true, anchor: done ? 'evening' : null, lessons: week.concat('2026-01-08').slice(0, done), active: week, advanced: week.concat('2026-01-08').slice(0, done) })
    const r = await p.evaluate(() => {
      const el = (id) => document.getElementById(id)
      el('planOptions').click()
      el('minute1').click()
      el('beginPlan').click()
      window.frame(60000)
      el('done').click()
      return !!el('morePaths')
    })
    assert.equal(r, said, 'after ' + done)
    if (!button) continue
    await p.evaluate((id) => document.getElementById(id).click(), button)
    if (said) assert.equal(await p.locator('[data-way]').count(), 4)
    else {
      assert.match(await p.locator('#details').innerText(), /When does a quiet minute fit you/)
      await p.evaluate(() => { document.querySelector('[data-anchor="tea"]').click(); document.getElementById('keepMoment').click() })
      assert.equal(await p.evaluate(() => JSON.parse(localStorage.path).anchor), 'tea')
    }
  }
})

test('a path started today can be practised today, and the finished one keeps its day', async (t) => {
  const today = ago(0)
  const p = await returning(t, { character: 'giant', version: 3, paced: true, lessons: [today], active: [today], advanced: [today] })
  const r = await p.evaluate(() => {
    const el = (id) => document.getElementById(id)
    el('showMap').click()
    el('allPaths').click()
    document.querySelector('[data-way="sleep"]').click()
    el('walk').click()
    const before = el('today').textContent
    el('planOptions').click()
    el('minute1').click()
    el('beginPlan').click()
    window.frame(61000)
    const path = JSON.parse(localStorage.path)
    return [before, el('details').textContent, path.lessons, path.kept.first]
  })
  assert.match(r[0], /Day 1 of 21/)
  assert.doesNotMatch(r[0], /complete|Practise again/)
  assert.match(r[1], /Day 1 complete/)
  assert.deepEqual(r.slice(2), [[today], [today]])
})
test('a silent phone says so, and one tap on the speaker plays the guide anyway', async (t) => {
  const p = await returning(t, undefined, handset)
  const r = await p.evaluate(() => {
    const el = (id) => document.getElementById(id), out = []
    window.phone.quiet = 'silent'
    el('planDay').click()
    out.push(el('message').textContent, el('audio').getAttribute('aria-label'), audible(), window.phone.calls.at(-1).aloud)
    el('audio').click()
    out.push(el('audio').getAttribute('aria-label'), audible(), window.phone.calls.at(-1).aloud, JSON.parse(localStorage.preferences).aloud)
    // The choice covers practices. The opening chime and taps still respect a silent phone.
    el('adjust').click()
    out.push(audible())
    el('audio').click()
    out.push(settings.aloud, settings.muted)
    window.phone.quiet = 'zero'
    settings.muted = false
    el('planDay').click()
    out.push(el('message').textContent)
    return out
  })
  assert.deepEqual(r, ['Your phone is on silent. Tap the speaker to play anyway.', 'Phone is on silent. Play sound anyway', false, false,
    'Mute sound', true, true, true, false, false, true, 'Media volume is off. Turn it up to hear the guide.'])
})
test('Begin today starts over a sheet left open, and keeps a reflection being written', async (t) => {
  const p = await returning(t, undefined, handset)
  const r = await p.evaluate(() => {
    const el = (id) => document.getElementById(id)
    window.openSection('begin-minute')
    window.frame(61000)
    const left = el('sheetTitle').textContent
    el('reflection').value = 'Quieter now'
    window.openSection('begin-today')
    return [left, sheet.open, session?.entry?.title, JSON.parse(localStorage.sessions)[0].note]
  })
  assert.deepEqual(r, ['Practice complete', false, 'Find your seat', 'Quieter now'])
})
test('messages in the player stay clear of its controls', async (t) => {
  const p = await returning(t)
  for (const [width, height] of [[390, 844], [320, 568], [844, 390]]) {
    await p.setViewportSize({ width, height })
    const r = await p.evaluate(() => {
      if (!session) document.getElementById('planDay').click()
      window.frame(300)
      announce('Your phone is on silent. Tap the speaker to play anyway.')
      for (const a of document.getElementById('message').getAnimations()) a.finish()
      const box = (at) => document.querySelector(at).getBoundingClientRect(), m = box('#message')
      const apart = (b) => !b.width || m.bottom <= b.top || m.top >= b.bottom || m.right <= b.left || m.left >= b.right
      return [m.top >= 0 && m.left >= 0 && m.right <= innerWidth, ...['#toggle', '#adjust', '#night', '#audio', '#hideCount', '#letGo', '#skipStep'].map((at) => apart(box(at)))]
    })
    assert.ok(r.every(Boolean), width + ' ' + r)
  }
})
test('ending early keeps the minutes, and most of a lesson is the lesson', async (t) => {
  const end = async (seconds, how) => {
    const p = await returning(t, { character: 'giant', version: 3, paced: true, minutes: 5, lessons: [ago(1)], active: [ago(1)], advanced: [ago(1)] }, handset)
    return p.evaluate(([seconds, how]) => {
      const el = (id) => document.getElementById(id)
      el('planDay').click()
      window.frame(seconds * 1000)
      if (how === 'phone') {
        window.pausePractice(true)
        // The page slept for an hour. Only the phone's own count is real.
        Object.assign(window.phone, { state: 'none', at: seconds * 1000 })
        window.frame(3600000)
        window.syncSession()
      } else el('adjust').click()
      const log = JSON.parse(localStorage.sessions || '[]'), path = JSON.parse(localStorage.path)
      return [log.map((r) => Math.round(r.length)), path.lessons.length, path.active.length, el('message').textContent, sheet.open]
    }, [seconds, how])
  }
  assert.deepEqual(await end(4), [[], 1, 1, 'Rest here. Your place is kept.', false])
  // A short one is in History. It is not a practice day.
  assert.deepEqual(await end(40), [[40], 1, 1, 'Saved · 0:40. Your place is kept.', false])
  assert.deepEqual(await end(150), [[150], 1, 2, 'Saved · 2:30. Your place is kept.', false])
  assert.deepEqual(await end(150, 'phone'), [[150], 1, 2, 'Saved · 2:30. Your place is kept.', false])
  const most = await end(245)
  assert.deepEqual([most[0], most[1], most[4]], [[245], 2, true])
})

test('My Path fits one screen at usual sizes, and very large text scrolls to everything', async (t) => {
  const walked = Array.from({ length: 9 }, (_, i) => ago(10 - i))
  for (const state of [{ lessons: [], active: [] }, { lessons: walked, active: walked }, { lessons: week, active: week, path: 'pressure' }]) {
    const p = await returning(t, { version: 3, paced: true, advanced: state.lessons, ...state })
    for (const [width, height] of [[320, 568], [360, 640], [360, 800], [412, 915], [800, 1280], [800, 360]]) {
      await p.setViewportSize({ width, height })
      const over = await p.evaluate(() => ['showToday', 'showMap'].map((id) => {
        document.getElementById(id).click()
        const view = document.getElementById('practice')
        return [view.scrollHeight - view.clientHeight, view.scrollWidth - view.clientWidth]
      }))
      assert.deepEqual(over, [[0, 0], [0, 0]], width + 'x' + height)
    }
    await p.setViewportSize({ width: 360, height: 740 })
    const reached = await p.evaluate(() => {
      document.getElementById('showToday').click()
      const sizes = [...document.querySelectorAll('body *')].map((el) => [el, parseFloat(getComputedStyle(el).fontSize)])
      for (const [el, size] of sizes) el.style.fontSize = size * 2 + 'px'
      const view = document.getElementById('practice')
      view.scrollTop = 1e5
      return [view.scrollTop > 0, document.getElementById('allPractices').getBoundingClientRect().bottom <= view.getBoundingClientRect().bottom + 1, view.scrollWidth <= view.clientWidth]
    })
    assert.deepEqual(reached, [true, true, true])
  }
})
test('renaming Studio to My Rhythm keeps saved rhythms, old history, its filter and its links', async (t) => {
  const p = await returning(t)
  const kept = { id: -1, pattern: [4, 0, 6, 0], target: 5, mode: 'minutes', key: 'abcdefgh', name: 'Evening wind down', tag: 'Calm', pinned: true }
  const old = { time: 1767000000000, length: 300, id: 0, source: 'Studio' }
  await p.evaluate(([kept, old]) => {
    localStorage.savedRhythms = JSON.stringify([kept])
    localStorage.sessions = JSON.stringify([old])
  }, [kept, old])
  const before = await p.evaluate(() => [localStorage.savedRhythms, localStorage.sessions, localStorage.path])
  await p.goto('https://pranatma.invalid/index.html?again#studio')
  const r = await p.evaluate(() => {
    const el = (id) => document.getElementById(id)
    const out = [document.querySelector('nav [aria-current]').textContent.trim()]
    document.querySelector('[data-tab=practice]').click()
    el('showHistory').click()
    document.querySelector('[data-source=Studio]').click()
    out.push(document.querySelectorAll('#history .row').length, el('history').textContent.includes('My Rhythm'))
    document.querySelector('[data-source=Explore]').click()
    out.push(document.querySelectorAll('#history .row').length, el('favourites').textContent, [...document.body.children].some((el) => el.tagName !== 'SCRIPT' && /\bStudio\b/.test(el.textContent)))
    return out
  })
  assert.deepEqual(r, ['My Rhythm', 1, true, 0, 'Evening wind down', false])
  assert.deepEqual(await p.evaluate(() => [localStorage.savedRhythms, localStorage.sessions, localStorage.path]), before)
})
const shopper = (plan) => {
  window.asked = []
  window.Android = {
    pulse: () => {},
    shopPlan: () => window.plan || '',
    shop(action) {
      if (!['owned', 'look'].includes(action)) window.asked.push(action)
      if (action === 'year') window.plan = 'year'
      if (action === 'buy') window.plan = window.plan === 'year' ? 'both' : 'life'
      if (action !== 'owned') setTimeout(() => window.shopNews(!!window.plan, '₹1,299', '', window.plan || '', '₹499'), 0)
      return !!window.plan
    },
  }
  window.plan = plan
}
const press = (p) => (at) => p.evaluate((at) => document.querySelector(at).click(), at)
const settled = (p, test, arg) => p.waitForFunction(test, arg ?? null, { polling: 50, timeout: 5000 })
test('Plus shows both prices from Google Play, says what renews, and lets a yearly owner buy for life', async (t) => {
  const p = await returning(t, { character: 'giant', lessons: week, active: week, advanced: week, version: 3, paced: true })
  await p.evaluate(shopper, '')
  const click = press(p)
  await click('#showMap')
  await click('#allPaths')
  await click('#aboutLife')
  await settled(p, () => /499/.test(document.getElementById('buyYear').textContent))
  assert.equal(await p.locator('#buyYear').innerText(), 'Yearly · ₹499 a year')
  assert.equal(await p.locator('#buyLife').innerText(), 'For life · ₹1,299 once')
  assert.match(await p.locator('#shopTerms').innerText(), /renews each year at the price shown until you cancel/)
  await click('#buyYear')
  await settled(p, () => !document.getElementById('sheet').open)
  await click('#allPaths')
  await click('#aboutLife')
  await settled(p, () => /active/.test(document.getElementById('buyYear').textContent))
  assert.equal(await p.locator('#manageYear').isVisible(), true)
  await click('#buyLife')
  await settled(p, () => /for life/.test(document.getElementById('buyLife').textContent))
  assert.match(await p.locator('#shopTerms').innerText(), /yearly plan still renews\. Cancel it in Google Play/)
  await click('#manageYear')
  assert.deepEqual(await p.evaluate(() => window.asked), ['year', 'buy', 'manage'])
  // When a yearly plan ends, the days already walked and everything made stay.
  const before = await p.evaluate(() => localStorage.path)
  await p.evaluate(() => { sheet.close(); window.shopNews(false, '₹1,299', 'ended', '', '₹499') })
  assert.match(await p.locator('#message').innerText(), /Everything you did is still here/)
  assert.equal(await p.evaluate(() => localStorage.path), before)
})
test('an owner from before the yearly plan keeps everything, even when the phone answers in the old way', async (t) => {
  const p = await returning(t, { character: 'giant', lessons: week, active: week, advanced: week, version: 3, paced: true })
  await p.evaluate(() => window.shopNews(true, '$9.99', ''))
  assert.deepEqual(await p.evaluate(() => [shop.owned, shop.plan]), [true, 'life'])
})
test('a personal plan is made, practised, counted once and asks for Plus after its free sessions', async (t) => {
  const p = await returning(t, { character: 'giant', lessons: week, active: week, advanced: week, version: 3, paced: true })
  await p.evaluate(shopper, '')
  const click = press(p)
  await click('[data-tab=explore]')
  await click('#myPlan')
  assert.equal(await p.locator('#makePlan').isDisabled(), true)
  await click('[data-goal=rest]')
  await click('#planMinutes [data-minutes="5"]')
  await click('#makePlan')
  assert.match(await p.locator('#details').innerText(), /SESSION 1 OF 20 · WEEK 1 OF 4/i)
  await click('#beginPlan')
  assert.deepEqual(await p.evaluate(() => [session.entry.programme, plan.duration, plan.pattern]), [true, 180, [3, 0, 4, 0]])
  const path = await p.evaluate(() => JSON.parse(localStorage.path).lessons)
  await p.evaluate(() => window.frame(181000))
  assert.match(await p.locator('#details').innerText(), /Session 1 of 20 done/)
  const saved = await p.evaluate(() => [JSON.parse(localStorage.programme), JSON.parse(localStorage.sessions)[0], JSON.parse(localStorage.path).lessons])
  assert.equal(saved[0].done[0].at, saved[1].time)
  assert.equal(saved[1].practice, 'long-exhale')
  assert.deepEqual(saved[2], path)
  // Most of a session counts when the app is closed on it, and only once.
  await p.evaluate(() => {
    sheet.close()
    localStorage.programme = JSON.stringify({ ...JSON.parse(localStorage.programme), done: [] })
  })
  await p.reload()
  await p.evaluate(() => { plus.plan(); document.getElementById('beginPlan').click(); window.frame(170000); checkpoint() })
  for (let i = 0; i < 2; i++) {
    await p.reload()
    assert.deepEqual(await p.evaluate(() => [historyLog.length, historyLog[0].ended, JSON.parse(localStorage.programme).done.map((d) => d.at === historyLog[0].time)]), [2, 'interrupted', [true]])
  }
  await p.evaluate(() => { sheet.open && sheet.close(); plus.plan() })
  assert.match(await p.locator('#details').innerText(), /waits for tomorrow/)
  // Three sessions later the plan stays where it is and the offer opens instead.
  await p.evaluate(() => {
    const old = JSON.parse(localStorage.programme)
    localStorage.programme = JSON.stringify({ ...old, done: [1, 2, 3].map((n) => ({ on: '2026-01-0' + n, at: n })) })
  })
  await p.reload()
  await p.evaluate(shopper, '')
  await p.evaluate(() => plus.plan())
  await click('#beginPlan')
  assert.equal(await p.evaluate(() => !!session), false)
  assert.match(await p.locator('#details').innerText(), /free sessions of your plan/)
  await settled(p, () => !document.getElementById('buyYear').disabled)
  await click('#buyYear')
  await settled(p, () => !document.getElementById('sheet').open)
  await p.evaluate(() => plus.plan())
  await click('#beginPlan')
  assert.equal(await p.evaluate(() => session?.entry?.programme), true)
})
test('one flow is free, its name stays plain text, and it plays through every change', async (t) => {
  const p = await returning(t, { character: 'giant', lessons: week, active: week, advanced: week, version: 3, paced: true })
  const click = press(p)
  await click('[data-tab=explore]')
  await click('#myFlows')
  await click('#newFlow')
  await p.locator('#flowName').fill('<img src=x onerror=alert(1)>')
  await p.locator('[data-part=minutes][data-at="0"]').selectOption('30')
  assert.match(await p.locator('#flowSum').innerText(), /32\smin\. Up to 30 minutes is free/)
  assert.equal(await p.locator('#saveFlow').isDisabled(), true)
  await p.locator('[data-part=minutes][data-at="0"]').selectOption('1')
  await click('#saveFlow')
  await click('#playFlow')
  assert.equal(await p.locator('#name').innerText(), '<img src=x onerror=alert(1)>')
  await p.evaluate(() => window.frame(56000))
  assert.match(await p.locator('#summary').innerText(), /Next · Bhrāmarī/)
  await p.evaluate(() => window.frame(6000))
  assert.match(await p.locator('#summary').innerText(), /Round 1 of/)
  await click('#stepDown')
  assert.equal(await p.evaluate(() => plan.duration), 180)
  await p.evaluate(() => window.frame(120000))
  const record = await p.evaluate(() => JSON.parse(localStorage.sessions)[0])
  assert.deepEqual([record.practice, record.length, record.source], ['flow', 180, 'Explore'])
  // A shared picture never carries a name someone typed.
  assert.equal(await p.evaluate((r) => trail.technique(r), record), 'A flow of techniques')
  await p.evaluate(() => { sheet.close(); plus.flowPage() })
  assert.equal(await p.locator('#details img[src=x]').count(), 0)
  await click('#newFlow')
  assert.equal(await p.locator('#sheetTitle').innerText(), 'Prāṇātma Plus')
  await p.evaluate(() => { sheet.close(); plus.flowPage() })
  await click('[data-flow="1"]')
  await click('#tasteFlow')
  assert.equal(await p.evaluate(() => plan.duration), 240)
})
test('patterns show one finding for free, keep the rest for Plus, and a reset clears everything new', async (t) => {
  const p = await returning(t, { character: 'giant', lessons: week, active: week, advanced: week, version: 3, paced: true })
  await p.evaluate(() => {
    localStorage.sessions = JSON.stringify(Array.from({ length: 8 }, (_, i) => ({ id: -1, time: Date.now() - (i + 1) * 864e5, length: 300, practice: 'bhramari', source: 'Explore', feeling: 'Calmer' })))
  })
  await p.reload()
  const click = press(p)
  await p.evaluate(() => plus.patternPage())
  const free = await p.locator('#details').innerText()
  assert.match(free, /After Bhrāmarī, you chose Calmer all 8 times/)
  assert.match(free, /2 more patterns/)
  assert.doesNotMatch(free, /5 to 10 minutes/)
  await p.evaluate(() => { sheet.close(); window.shopNews(true, '', '', 'year', ''); plus.patternPage() })
  assert.match(await p.locator('#details').innerText(), /After sessions of 5 to 10 minutes[\s\S]*Your last 12 months/i)
  await p.evaluate(() => { sheet.close(); localStorage.flows = '[]'; localStorage.programme = '{}' })
  await click('#reset')
  await click('#confirmReset')
  assert.deepEqual(await p.evaluate(() => [localStorage.flows, localStorage.programme, localStorage.sessions]), [undefined, undefined, undefined])
})
test('progress saved by 2.2.1 opens unchanged, and damaged new data never blocks the app', async (t) => {
  const p = await returning(t, { character: 'giant', version: 3, path: 'sleep', lessons: week.slice(0, 3), kept: { first: week }, active: week, advanced: week, paced: true })
  const old = await p.evaluate(() => {
    localStorage.sessions = JSON.stringify([{ id: -1, time: 1767200000000, length: 300, character: 'giant', day: 3, path: 'sleep', source: 'My Path', feeling: 'Same' }])
    localStorage.savedRhythms = JSON.stringify([{ key: 'k', name: 'Mine', tag: 'Calm', pinned: true, id: -1, pattern: [4, 0, 6, 0], target: 5, mode: 'minutes' }])
    localStorage.flows = '{"a":'
    localStorage.programme = '[1]'
    return ['path', 'sessions', 'savedRhythms'].map((k) => localStorage[k])
  })
  await p.reload()
  await p.evaluate(() => { plus.flowPage(); sheet.close(); plus.plan() })
  assert.equal(await p.locator('#sheetTitle').innerText(), 'A plan for you')
  assert.deepEqual(await p.evaluate(() => ['path', 'sessions', 'savedRhythms'].map((k) => localStorage[k])), old)
})
// The phone's own folder, kept between launches, and a clock that goes on without the page.
const folder = (files) => {
  const all = (window.files = JSON.parse(sessionStorage.files || 'null') || files || {})
  const store = (name, text) => { all[name] = text; sessionStorage.files = JSON.stringify(all) }
  window.phone = { state: 'none', at: 0 }
  window.Android = {
    pulse: () => {},
    keepProgress: (json) => store('backup', json), keptProgress: () => all.backup || '',
    keepRescue: (slot, json) => store(slot, json), rescue: (slot) => all[slot] || '',
    keepSession: (json) => { store('open', json); store('clock', '') }, openSession: () => (all.open ? all.open + '\n' + (all.clock || '') : ''),
    carry: (title, cues, elapsed, length, volume, running) => { window.phone = { state: !cues ? 'none' : running ? 'running' : 'paused', at: elapsed }; return true },
    carried: () => window.phone.state + ' ' + window.phone.at + (window.phone.why ? ' ' + window.phone.why : ''),
  }
}
async function updated(t, saved, files) {
  const p = await open(t, { fresh: true })
  await p.evaluate((saved) => { localStorage.clear(); sessionStorage.clear(); for (const [k, v] of Object.entries(saved)) localStorage.setItem(k, v) }, saved)
  await p.addInitScript(`(${folder})(${JSON.stringify(files || null)})`)
  await p.reload()
  return p
}
const savedBy = readdirSync('tests/saved').map((file) => [file, JSON.parse(readFileSync('tests/saved/' + file, 'utf8'))])
const inside = (p) => p.evaluate(() => {
  const { lessons, active, advanced, completed, character } = JSON.parse(localStorage.path)
  return { sessions: JSON.parse(localStorage.sessions).length, lessons: lessons.length, active: active.length, advanced: advanced.length, completed: completed.length, character, shields: Array.from({ length: 21 }, (_, i) => PranatmaFactory.earned(pathChoice, i + 1, 'first')).filter(Boolean).length, volume: settings.volume, tone: settings.tone, holdFree: settings.holdFree, rhythms: savedRhythms.length, open: $('discovery').open }
})
test('updating from every earlier version opens on the same progress, and a new practice only adds to it', async (t) => {
  for (const [name, saved] of savedBy) {
    const p = await updated(t, saved)
    const now = await inside(p)
    assert.deepEqual(now, { sessions: 29, lessons: 3, active: 24, advanced: 24, completed: 1, character: 'giant', shields: 21, volume: 33, tone: 'Jade', holdFree: JSON.parse(saved.preferences).holdFree === true, rhythms: saved.savedRhythms ? 1 : 0, open: false }, name)
    const notes = await p.evaluate(() => historyLog.filter((r) => r.note).map((r) => r.note))
    assert.deepEqual(notes, ['शांत 🌙 "quiet"'], name)
    await p.evaluate(() => { for (const d of document.querySelectorAll('dialog[open]')) d.close(); start(); window.frame(plan.duration * 1000 + 10); window.frame(10) })
    await p.reload()
    const next = await inside(p)
    assert.deepEqual([next.sessions, next.active, next.shields], [30, 25, 21], name)
    assert.deepEqual(JSON.parse(await p.evaluate(() => JSON.parse(window.files.update).data.sessions)).length, 29, name)
  }
})
test('damaged progress and changes lost in a shutdown come back by themselves', async (t) => {
  const p = await updated(t, savedBy.at(-1)[1])
  await p.evaluate(() => writeCopy())
  await p.evaluate(() => { localStorage.setItem('path', '{"version":3,"les'); localStorage.setItem('sessions', 'x') })
  await p.reload()
  let now = await inside(p)
  assert.deepEqual([now.sessions, now.active, now.open], [29, 24, false])
  await p.evaluate(() => {
    const before = { ...localStorage }
    storePath({ minutes: 20 })
    writeCopy()
    for (const [k, v] of Object.entries(before)) localStorage.setItem(k, v)
  })
  await p.reload()
  assert.equal(await p.evaluate(() => pathChoice.minutes), 20)
  await p.evaluate(() => localStorage.clear())
  await p.reload()
  now = await inside(p)
  assert.deepEqual([now.sessions, now.active, now.open], [29, 24, false])
  await p.evaluate(() => { $('reset').click(); $('confirmReset').click() })
  await p.reload()
  assert.deepEqual(await p.evaluate(() => [historyLog.length, pathChoice.active.length, $('discovery').open]), [0, 0, true])
})
test('a record this version cannot show is written back untouched', async (t) => {
  const saved = savedBy.at(-1)[1], odd = { id: 99, time: 5, length: 60, from: 'a later version' }
  const p = await updated(t, { ...saved, sessions: JSON.stringify([...JSON.parse(saved.sessions), odd]) })
  await p.evaluate(() => saveHistory())
  assert.deepEqual(await p.evaluate(() => [historyLog.length, JSON.parse(localStorage.sessions).at(-1)]), [29, odd])
})
const open4 = { character: 'giant', version: 3, paced: true, minutes: 5, lessons: [ago(1)], active: [ago(1)], advanced: [ago(1)] }
test('swiping the app away keeps the minutes once, as interrupted, and most of a lesson still counts', async (t) => {
  for (const [seconds, lessons] of [[150, 1], [250, 2]]) {
    const p = await updated(t, { path: JSON.stringify(open4) })
    await p.evaluate((seconds) => {
      for (const d of document.querySelectorAll('dialog[open]')) d.close()
      $('planDay').click()
      window.frame(1000)
      Android.keepRescue('clockless', '')
      window.files.clock = seconds * 1000 + ' ' + Date.now()
      sessionStorage.files = JSON.stringify(window.files)
    }, seconds)
    assert.equal(await p.evaluate(() => localStorage.sessions), undefined)
    for (let launch = 0; launch < 2; launch++) {
      await p.reload()
      const [log, done, left] = await p.evaluate(() => [JSON.parse(localStorage.sessions), pathChoice, [localStorage.open, window.files.open]])
      assert.deepEqual([log.length, log[0].length, log[0].ended, log[0].day, done.lessons.length, done.active.length], [1, seconds, 'interrupted', 2, lessons, 2])
      assert.ok(log[0].cycles > 3 && log[0].breaths >= log[0].cycles)
      assert.deepEqual(left, [undefined, ''])
    }
    await p.evaluate(() => { document.querySelector('[data-tab="practice"]').click(); updateHistory() })
    assert.match(await p.locator('#history').textContent(), /Interrupted · \d+ cycles/)
  }
})
test('a page that closes without a phone service keeps its own count, and three first breaths stay a try', async (t) => {
  const p = await returning(t)
  await p.evaluate(() => { start(); window.frame(33000); checkpoint() })
  await p.reload()
  assert.deepEqual(await p.evaluate(() => historyLog.map((r) => [r.length, r.ended, r.cycles])), [[33, 'interrupted', 4]])
  await p.evaluate(() => { start(PranatmaFactory.characters[0]); window.frame(9000); checkpoint() })
  await p.reload()
  assert.equal(await p.evaluate(() => historyLog.length), 1)
})
test('completed, stopped and lapsed sessions are told apart, and no end is written twice', async (t) => {
  const p = await updated(t, { path: JSON.stringify(open4) })
  const r = await p.evaluate(() => {
    for (const d of document.querySelectorAll('dialog[open]')) d.close()
    const close = () => sheet.open && sheet.close()
    start(); window.frame(plan.duration * 1000 + 10); window.frame(10); close()
    start(); window.frame(20000); pause(); resume(); window.frame(5000); $('adjust').click(); close()
    start(); window.frame(1000); window.phone = { state: 'none', at: 41000, why: 'lapsed' }; window.syncSession(); window.syncSession(); close()
    return historyLog.map((r) => [Math.round(r.length), r.ended, r.cycles])
  })
  assert.deepEqual(r, [[41, 'interrupted', 5], [25, 'stopped', 3], [80, 'completed', 10]])
})
test('shields earned in older versions keep their place, their crowns and their cup', async (t) => {
  const days = (n, month) => Array.from({ length: n }, (_, i) => `2025-${month}-${String(i + 1).padStart(2, '0')}`)
  const done = (path) => ({ cycle: 1, character: 'spark', on: '2025-03-21', path })
  const cases = [
    // What was saved, then how many shields and which crowns the shelf must show on the first path.
    [{ version: 1, character: 'spark', paced: true, spark: '2025-01-01' }, 1, {}, false],
    [{ version: 2, character: 'spark', lessons: days(9, '01') }, 9, {}, false],
    [{ version: 2, character: 'spark', lessons: days(2, '03'), advanced: [...days(21, '01'), ...days(2, '03')] }, 21, { 1: 1, 2: 1 }, true],
    [{ version: 3, character: 'spark', path: 'first', lessons: days(8, '04'), advanced: [...days(21, '01'), ...days(21, '02'), ...days(21, '03'), ...days(8, '04')],
      completed: [done('first'), done('first'), done('first')] }, 21, { 1: 3, 8: 3, 9: 2, 21: 2 }, true],
    [{ version: 3, character: 'spark', path: 'sleep', lessons: days(4, '02'), kept: { first: days(15, '01') }, advanced: [...days(15, '01'), ...days(4, '02')] }, 15, {}, false],
  ]
  for (const [saved, count, crowns, cup] of cases) {
    const p = await returning(t, saved)
    const r = await p.evaluate(() => {
      shelf.show(null, 'first')
      const level = (src) => ['laurel', 'jewels', 'halo'].filter((part) => decodeURIComponent(src).includes(`class="${part}"`)).length
      const own = [...document.querySelectorAll('[data-shield]:enabled')]
      return [own.length, Object.fromEntries(own.map((b) => [b.dataset.shield, level(b.querySelector('img').src)]).filter((x) => x[1])), !!document.getElementById('trophy')]
    })
    assert.equal(r[0], count)
    for (const [day, level] of Object.entries(crowns)) assert.equal(r[1][day], level, 'day ' + day)
    if (!Object.keys(crowns).length) assert.deepEqual(r[1], {})
    assert.equal(r[2], cup)
  }
})
test('each tier lands with its own touch, and quiet practice or a closed sheet stays still', async (t) => {
  const p = await returning(t, { version: 3, character: 'spark', lessons: Array.from({ length: 21 }, (_, i) => '2025-01-' + String(i + 1).padStart(2, '0')) }, () => { window.Android = { pulse: (value) => window.pulses.push(value) } })
  const felt = (day, setup = '') => p.evaluate(async ([day, setup]) => {
    window.pulses = []
    pathChoice.quiet = setup === 'quiet'
    shelf.reveal(day, true)
    if (setup === 'closed') sheet.close()
    await new Promise((done) => setTimeout(done, 950))
    return window.pulses.filter((x) => x !== 'stop').join()
  }, [day, setup])
  assert.deepEqual([await felt(3), await felt(10), await felt(20), await felt(0)], ['bronze', 'silver', 'gold', 'gold'])
  assert.deepEqual([await felt(3, 'quiet'), await felt(3, 'closed')], ['', ''])
})
test('the shelf and a new shield fit the smallest phone, and a finger turns the metal', async (t) => {
  const p = await returning(t, { version: 3, character: 'spark', lessons: Array.from({ length: 17 }, (_, i) => '2025-01-' + String(i + 1).padStart(2, '0')) })
  await p.setViewportSize({ width: 320, height: 568 })
  await p.evaluate(() => shelf.show())
  const loaded = await p.evaluate(async () => {
    const all = [...document.querySelectorAll('#details img')]
    for (const img of all) img.loading = 'eager'
    await Promise.all(all.map((img) => img.decode()))
    return [all.every((img) => img.naturalWidth > 0), sheet.scrollWidth <= sheet.clientWidth]
  })
  assert.deepEqual(loaded, [true, true])
  await p.evaluate(() => shelf.reveal(16))
  const box = await p.locator('.relic').boundingBox()
  await p.mouse.move(box.x + box.width * .5, box.y + box.height * .5)
  await p.mouse.down()
  await p.mouse.move(box.x + box.width * .9, box.y + box.height * .2)
  const lean = () => p.evaluate(() => Number(document.querySelector('.relic').style.getPropertyValue('--x')))
  assert.ok(await lean() > .5)
  await p.mouse.up()
  assert.equal(await lean(), 0)
  const at = await p.evaluate(() => document.getElementById('shareAward').getBoundingClientRect().bottom)
  assert.ok(at <= 568, 'Share is in reach: ' + at)
})
// The parts of 2.3.0 were built apart. These tests look at the places where they meet.
test('in every practice each breath sound fills its own count, holds are silent and no word runs over', async (t) => {
  const p = await returning(t, { version: 3, character: 'giant', lessons: week, active: week, advanced: week, paced: true }, handset)
  const { bad, made, kinds } = await p.evaluate(() => {
    const { characters, lesson, pathLesson, paths, standalone, flows, programme } = PranatmaFactory
    const bad = [], kinds = {}
    let made = 0
    Object.assign(settings, { voice: 'every', holdFree: false, sound: 'Singing bowls' })
    const check = (name) => {
      const lines = window.phone.calls.at(-1).cues.split('\n').map((l) => l.split('|')), phases = plan.phases
      if (!session) return bad.push(name + ': did not start')
      made++
      const ms = (n) => Math.round(n * 1000)
      const at = new Map()
      for (const l of lines) if ('atnv'.includes(l[1])) at.set(Number(l[0]), [...(at.get(Number(l[0])) || []), l])
      const natural = plan.mode === 'natural' || session.own
      let breaths = 0
      for (const [i, s] of phases.entries()) {
        const here = at.get(ms(s.start)) || [], air = here.filter((l) => l[1] === 'a').map((l) => l[2].split(',').map(Number))
        const wants = !natural && !plan.silent && (s.kind === 0 || s.kind === 2 && !s.hum && !s.sound)
        if (air.length !== (wants ? 1 : 0)) bad.push(name + ': ' + air.length + ' breaths at ' + s.start)
        for (const a of air) { breaths++; if (a[0] !== s.kind || Math.abs(a[1] - (s.end - s.start)) > .001) bad.push(name + ': breath length at ' + s.start) }
        if (s.kind % 2 && here.length) bad.push(name + ': sound in a hold at ' + s.start)
        if (i && Math.abs(phases[i - 1].end - s.start) > 1e-6) bad.push(name + ': a gap at ' + s.start)
        for (const [, k, v] of here) {
          const room = s.end - s.start
          if (k === 'v' && v.startsWith('voice/') && sounds.ends(v.split(',')[0]) > room + .001) bad.push(name + ': words run over at ' + s.start)
          if (s.kind < 4 && (k === 't' || k === 'n') && phases[i + 1]?.kind % 2 && v.split(';').some((x) => Number(x.split(',')[1]) + Number(x.split(',')[3]) > room + .001)) bad.push(name + ': a bowl rings into a hold at ' + s.start)
        }
      }
      if (lines.filter((l) => l[1] === 'a').length !== breaths) bad.push(name + ': a breath outside its phase')
      kinds[name.split(' ')[0]] = (kinds[name.split(' ')[0]] || 0) + 1
      end()
    }
    const play = (name, item, options = {}) => {
      if (item.character) pathChoice.character = item.character
      trail.begin(item, { ...trail.preferencesFor(item), paced: true, ...options })
      check(name)
    }
    for (const c of characters) for (let day = 1; day <= 21; day++) {
      const item = trail.describe(lesson(c.id, day))
      play('first ' + c.id + day, item)
      if (item.deeper) play('deeper ' + c.id + day, item, { deeper: true })
    }
    for (const way of paths) for (let day = 1; day <= 21; day++) play('path ' + way.id + day, trail.describe(pathLesson(way.id, 'giant', day)))
    for (const s of standalone) for (const minutes of [1, 7, 30]) (s.paces || [0]).forEach((_, pace) => play('explore ' + s.id + minutes, trail.describe(s), { minutes, pace }))
    for (const f of flows.made) play('flow ' + f.key, { id: 'flow', title: f.name, steps: f.steps, minutes: flows.minutesOf(f.steps), symbol: 'vessel', mode: 'natural', prompt: '.' })
    for (const goal of Object.values(programme.goals)) for (const [a, b] of goal.ladder) play('plan ' + goal.main + a, { ...trail.describe(standalone.find((s) => s.id === goal.main)), paces: [[a, 0, b, 0]], minutes: 30, weekly: true, programme: true }, { minutes: 30, pace: 0 })
    for (const pattern of [[4, 4, 4, 4], [4, 7, 8, 0], [1, 0, 1, 0], [2.5, .5, 3.5, 1.5], [12,12,16,10], [5.5, 0, 5.5, 0]]) {
      config = { id: -1, pattern, target: 5, mode: 'minutes' }
      plan = rhythmPlan(config)
      start()
      check('rhythm ' + pattern)
    }
    return { bad, made, kinds }
  })
  assert.deepEqual(bad.slice(0, 20), [])
  assert.ok(made > 350 && kinds.rhythm === 6, JSON.stringify(kinds))
})
test('everything the app saves is either in the copies or is left out on purpose', async (t) => {
  const p = await returning(t, { version: 3, character: 'giant', lessons: week, active: week, advanced: week, paced: true }, handset)
  await p.evaluate(() => {
    localStorage.flows = JSON.stringify([{ key: 'a', name: 'Mine', steps: [{ practice: 'bhramari', minutes: 2 }] }])
    localStorage.programme = JSON.stringify({ version: 1, goal: 'rest', minutes: 5, days: 3, weeks: 2, base: 0, made: '2026-12-30', done: [{ on: '2026-12-30', at: 5 }] })
  })
  await p.reload()
  const r = await p.evaluate(() => {
    for (const el of document.querySelectorAll('input[type=checkbox]')) if (el.onchange) el.click()
    start(); window.frame(30000); checkpoint(); document.getElementById('adjust').click()
    shelf.show()
    const copy = JSON.parse(vault.pack((key) => localStorage.getItem(key), 1)).data
    return { left: Object.keys(localStorage).filter((key) => !(key in copy)), flows: copy.flows, programme: copy.programme }
  })
  const known = ['rev', 'schema', 'build', 'open', 'openAt', 'introduced', 'meeting']
  assert.deepEqual(r.left.filter((key) => !known.includes(key)), [])
  assert.match(r.flows, /bhramari/)
  assert.match(r.programme, /"at":5/)
})
test('pausing and easing inside a flow keep the breath sound on the same count as the screen', async (t) => {
  const p = await returning(t, { version: 3, character: 'giant', lessons: week, active: week, advanced: week, paced: true }, handset)
  const r = await p.evaluate(() => {
    const steps = [{ practice: 'long-exhale', minutes: 2 }, { practice: 'sama-vritti', minutes: 2 }]
    trail.begin({ id: 'flow', title: 'Two', steps, minutes: 4, symbol: 'vessel', mode: 'natural', prompt: '.' }, { ...trail.preferencesFor({ id: 'flow' }), minutes: 4, paced: true })
    const agree = () => {
      const call = window.phone.calls.at(-1)
      const airs = call.cues.split('\n').map((l) => l.split('|')).filter((l) => l[1] === 'a').map(([at, , v]) => [Number(at), ...v.split(',').slice(0, 2).map(Number)])
      const want = plan.phases.filter((s) => s.kind === 0 || s.kind === 2).map((s) => [Math.round(s.start * 1000), s.kind, Number((s.end - s.start).toFixed(4))])
      return JSON.stringify(airs) === JSON.stringify(want) && airs.length > 10
    }
    const out = [agree()]
    window.frame(20000); document.getElementById('toggle').click(); window.frame(9000); document.getElementById('toggle').click()
    out.push(agree(), Math.round(session.timer.elapsed) === 20000)
    window.frame(1000); document.getElementById('stepDown').click()
    out.push(agree())
    window.frame(125000); window.frame(1000)
    const length = plan.duration
    window.frame(length * 1000)
    out.push(historyLog[0].length === length, historyLog[0].ended)
    return out
  })
  assert.deepEqual(r, [true, true, true, true, true, 'completed'])
})
test('My Path still fits one screen with a pinned rhythm and a welcome back', async (t) => {
  const p = await updated(t, savedBy.find(([name]) => name === '2.2.1.json')[1])
  await p.evaluate(() => { for (const d of document.querySelectorAll('dialog[open]')) d.close(); changeTab('practice'); document.getElementById('showToday').click() })
  assert.deepEqual(await p.evaluate(() => [!!document.querySelector('#today .host'), !!document.getElementById('favourites')]), [true, true])
  for (const [width, height] of [[320, 568], [360, 592], [360, 640], [360, 740], [412, 915], [740, 360], [780, 360], [915, 412]]) {
    await p.setViewportSize({ width, height })
    assert.equal(await p.evaluate(() => { const v = document.getElementById('practice'); return v.scrollHeight - v.clientHeight }), 0, width + 'x' + height)
    assert.equal(await p.locator('#planDay').isVisible(), true)
  }
})
