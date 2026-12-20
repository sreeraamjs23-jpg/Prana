'use strict'
const el = (id) => document.getElementById(id)
function menu(show) {
  el('menu').setAttribute('aria-expanded', show)
  el('links').classList.toggle('shown', show)
}
el('menu').onclick = () => menu(!el('links').classList.contains('shown'))
document.addEventListener('click', (event) => {
  if (!event.target.closest('#menu')) menu(false)
})
document.addEventListener('keydown', (event) => {
  if (event.key === 'Escape' && el('links').classList.contains('shown')) {
    menu(false)
    el('menu').focus()
  }
})
function home() {
  liveOrb(window.PranatmaFactory)
  // Preserve old web links when the app moves under /app/.
  if (
    /^#(path|studio|explore|discover|characters|practice=[a-z-]+|preset=-?\d+)$/.test(location.hash)
  )
    location.replace('./app/')
  let expanded = false
  const more = el('moreGuides')
  function filter(b) {
    const all = b.dataset.filter === 'All'
    more.hidden = !all
    more.setAttribute('aria-expanded', expanded)
    more.textContent = expanded ? 'Show fewer guides' : 'View all 8 guides'
    for (const [i, card] of Array.from(el('cards').children).entries())
      card.hidden = all ? !expanded && i >= 3 : card.dataset.category !== b.dataset.filter
    for (const opt of document.querySelectorAll('[data-filter]'))
      opt.setAttribute('aria-pressed', opt === b)
  }
  const allButton = document.querySelector('[data-filter="All"]')
  filter(allButton)
  for (const b of document.querySelectorAll('[data-filter]'))
    b.onclick = () => {
      expanded = b === allButton
      filter(b)
    }
  more.onclick = () => {
    expanded = !expanded
    filter(allButton)
    if (!expanded) el('exercises').scrollIntoView()
    else el('cards').children[3].focus({ preventScroll: true })
  }
}
function liveOrb(factory) {
  if (!factory || !window.IntersectionObserver || !window.ResizeObserver) return
  const canvas = el('living')
  let flower
  try {
    flower = new factory.Bloom(canvas)
  } catch {
    return
  }
  const motion = el('motion')
  const reduced = matchMedia('(prefers-reduced-motion: reduce)')
  const player = el('player')
  let running = !reduced.matches
  let visible = false,
    frame = 0,
    origin = 0,
    elapsed = 0,
    previous = -100
  function paint() {
    const phase = elapsed % 6000
    flower.draw(0.5 - 0.5 * Math.cos((phase * Math.PI) / 3000), phase >= 3000, false)
    canvas.parentElement.classList.add('live')
  }
  function tick(now) {
    if (now - previous >= 30) {
      elapsed = now - origin
      previous = now
      paint()
    }
    frame = requestAnimationFrame(tick)
  }
  function update() {
    cancelAnimationFrame(frame)
    if (running && visible && !document.hidden && !player.open) {
      origin = performance.now() - elapsed
      frame = requestAnimationFrame(tick)
    }
    motion.textContent = running ? 'Pause animation' : 'Play animation'
    motion.classList.toggle('playing', running)
    motion.hidden = false
  }
  new ResizeObserver(() => {
    if (!canvas.clientWidth) return
    flower.resize(canvas.clientWidth)
    paint()
  }).observe(canvas)
  new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting
    update()
  }).observe(canvas)
  new MutationObserver(update).observe(player, { attributes: true, attributeFilter: ['open'] })
  document.addEventListener('visibilitychange', update)
  reduced.addEventListener('change', () => {
    running = !reduced.matches
    update()
  })
  motion.onclick = () => {
    running = !running
    update()
  }
}
const rhythms = {
  custom: [3000, 4000],
  '3-3': [3000, 3000],
  '3-4': [3000, 4000],
  '4-4': [4000, 4000],
  natural: [0, 0],
  sides: [4000, 4000],
  hum: [4000, 6000],
  resonance: [5500, 5500],
}
function setupTimer() {
  const rhythm = el('rhythm'),
    minutes = el('minutes')
  const presets = JSON.parse(el('presets').textContent)
  const tips = {
    sides:
      'Skip this if either nostril is blocked. Use your right thumb to close the right nostril. Inhale left, then switch with your ring finger. Exhale right, inhale right, switch and exhale left. Allow four seconds each way without holding.',
    hum: 'Skip humming with an ear or nose infection. Inhale gently for four seconds. Hum softly on the exhale for up to six seconds. Stop the sound whenever you need to.',
    resonance:
      'Try 5½ seconds in and 5½ out. Choose a shorter rhythm if you have to take a deep breath to keep up.',
    natural: 'Let your breath come and go without a count. The timer will keep track of the time.',
  }
  function show(preset) {
    el('custom').hidden = rhythm.value !== 'custom'
    el('start').lastChild.textContent =
      'Start ' + (minutes.value === '1' ? 'one minute' : minutes.value + ' minutes')
    document.querySelector('h1').textContent = preset?.title || 'Breathing timer'
    el('cueHelp').textContent =
      tips[rhythm.value] || 'Breathe in as the petals open and out as they close.'
  }
  function read() {
    const params = new URLSearchParams(location.hash.slice(1))
    const choice = params.get('rhythm')
    rhythm.value = Object.hasOwn(rhythms, choice) ? choice : '3-3'
    minutes.value = ['1', '2', '4'].includes(params.get('minutes')) ? params.get('minutes') : '1'
    for (const key of ['inhale', 'exhale']) {
      const target = el(key)
      if (Array.from(target.options).some((o) => o.value === params.get(key)))
        target.value = params.get(key)
    }
    show(
      presets.find(
        (p) =>
          p.slug === params.get('practice') &&
          p.rhythm === rhythm.value &&
          String(p.minutes) === minutes.value,
      ),
    )
  }
  function change() {
    const params = new URLSearchParams({ rhythm: rhythm.value, minutes: minutes.value })
    if (rhythm.value === 'custom')
      for (const key of ['inhale', 'exhale']) params.set(key, el(key).value)
    history.replaceState(null, '', '#' + params.toString())
    show()
  }
  rhythm.onchange = minutes.onchange = el('inhale').onchange = el('exhale').onchange = change
  window.addEventListener('hashchange', read)
  read()
}

function setupPlayer() {
  const factory = window.PranatmaFactory
  const player = el('player')
  let inhale, exhale, mode, limit
  if (el('rhythm')) setupTimer()
  const motion = matchMedia('(prefers-reduced-motion: reduce)')
  let bloom, clock, frame, own
  function say(phase) {
    if (el('phase').textContent !== phase) el('phase').textContent = phase
  }
  function pause() {
    if (clock && !clock.paused) {
      clock.pause(performance.now())
      cancelAnimationFrame(frame)
      say('Paused')
      el('pause').textContent = 'Resume'
    }
  }
  function stop() {
    cancelAnimationFrame(frame)
    clock = null
    player.close()
  }
  function finish() {
    clock = null
    say('Complete')
    el('left').textContent = el('count').textContent = ''
    el('controls').hidden = true
    el('result').hidden = false
    el('done').focus({ preventScroll: true })
  }
  function tick(now) {
    if (!clock || clock.paused) return
    const ms = clock.sample(now)
    if (ms >= limit) return finish()
    const cycle = inhale + exhale || 6000
    const offset = ms % cycle
    const round = mode === 'sides' ? 2 * cycle : cycle
    if (!own && ms >= limit - (limit % round)) natural()
    const out = offset >= inhale
    const elapsed = out ? offset - inhale : offset
    const duration = (out ? exhale : inhale) || 3000
    const progress = elapsed / duration
    let cue = out ? 'Exhale' : 'Inhale'
    if (mode === 'sides') cue += (Math.floor(ms / cycle) % 2 === 0) === out ? ' right' : ' left'
    if (mode === 'hum' && out) cue = 'Hum'
    say(own ? 'Your pace' : cue)
    const count = own ? '' : String(Math.ceil((duration - elapsed) / 1000))
    if (el('count').textContent !== count) el('count').textContent = count
    const left = Math.ceil((limit - ms) / 1000) + ' seconds left'
    if (el('left').textContent !== left) el('left').textContent = left
    if (bloom)
      bloom.draw(
        own || motion.matches
          ? 0.54
          : 0.5 - 0.5 * Math.cos(Math.PI * (out ? 1 - progress : progress)),
        out && !own && !motion.matches,
        false,
      )
    frame = requestAnimationFrame(tick)
  }
  function start() {
    if (!factory || typeof player.showModal !== 'function') {
      location.href = el('orb') ? './equal-breathing/' : '../equal-breathing/'
      return
    }
    el('controls').hidden = false
    el('result').hidden = true
    el('pause').textContent = 'Pause'
    const selection = el('rhythm')?.value || el('start').dataset.rhythm || '3-3'
    limit = Number(el('minutes')?.value || el('start').dataset.minutes || 1) * 60000
    mode = selection
    const rhythm = rhythms[selection] || rhythms['3-3']
    inhale = rhythm[0]
    exhale = rhythm[1]
    if (mode === 'custom') {
      inhale = Number(el('inhale').value) * 1000
      exhale = Number(el('exhale').value) * 1000
    }
    own = selection === 'natural'
    el('natural').hidden = own
    el('sessionTitle').textContent = el('rhythm')
      ? el('rhythm').selectedOptions[0].textContent
      : 'One minute of equal breathing'
    if (el('start').dataset.practice)
      el('sessionTitle').textContent = document.querySelector('h1').textContent
    el('playerHint').textContent =
      mode === 'sides'
        ? 'Close the opposite nostril gently. Rest both hands if you need a break.'
        : mode === 'hum'
          ? 'Keep the hum soft. Stop before you run out of air.'
          : 'Keep it gentle. Stop if you feel dizzy or uncomfortable.'
    if (mode === 'custom')
      el('sessionTitle').textContent = inhale / 1000 + 's in · ' + exhale / 1000 + 's out'
    player.showModal()
    try {
      bloom ??= new factory.Bloom(el('bloom'))
      bloom.resize(el('bloom').clientWidth)
    } catch {
      bloom = null
    }
    clock = new factory.SessionClock(performance.now())
    tick(performance.now())
  }
  el('pause').onclick = () => {
    if (!clock) return
    if (!clock.paused) return pause()
    clock.resume(performance.now())
    el('pause').textContent = 'Pause'
    tick(performance.now())
  }
  function natural() {
    own = true
    el('count').textContent = ''
    el('playerHint').textContent =
      'Let your breath return to normal. Stop if you feel uncomfortable.'
    el('natural').hidden = true
    el('sessionTitle').textContent = 'Breathe naturally'
    if (document.activeElement === el('natural')) el('pause').focus()
  }
  el('natural').onclick = natural
  el('end').onclick = el('done').onclick = stop
  player.oncancel = stop
  el('start').onclick = start
  if (el('orb')) el('orb').onclick = start
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) pause()
  })
  window.addEventListener('blur', pause)
  window.addEventListener('pagehide', pause)
}
if (el('orb')) home()
if (el('start')) setupPlayer()

const share = el('shareDialog')
const address = el('publicAddress')
el('shareSite').onclick = () => {
  el('copied').textContent = ''
  address.hidden = true
  share.showModal()
}
share.querySelector('.exit').onclick = () => share.close()
el('copySite').onclick = async () => {
  try {
    await navigator.clipboard.writeText(address.value)
    el('copied').textContent = 'Link copied'
  } catch {
    address.hidden = false
    address.select()
    el('copied').textContent = 'Select and copy this address.'
  }
}
if (navigator.share) {
  el('nativeShare').hidden = false
  el('nativeShare').onclick = async () => {
    try {
      await navigator.share({ title: document.title, url: address.value })
    } catch (e) {
      if (e.name !== 'AbortError') el('copied').textContent = 'Use Copy link to share instead.'
    }
  }
}
if (el('watch')) {
  const film = el('launchFilm')
  const viewer = el('filmDialog')
  el('watch').onclick = () => {
    viewer.showModal()
    film.currentTime = 0
    film.play().catch(() => {})
  }
  const stopFilm = () => {
    film.pause()
    viewer.close()
  }
  viewer.querySelector('.exit').onclick = stopFilm
  viewer.oncancel = stopFilm
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) film.pause()
  })
}

function companions(factory) {
  const section = el('companions')
  if (!section || !factory) return
  let person = factory.characters[0]
  const day = el('day')
  const link = el('sampleLink')
  const art = factory.characters.map((p) => factory.art(p.id, p.color))
  function lesson() {
    const n = day.valueAsNumber
    const entry = factory.lesson(person.id, n)
    el('dayLabel').textContent = 'Day ' + n + ' of 21'
    el('dayTitle').textContent = entry.title
    el('dayPrompt').textContent = entry.prompt
    el('prevDay').disabled = n === 1
    el('nextDay').disabled = n === 21
    const rhythm = { soft: '3-4', short: '3-3', equal: '4-4', natural: 'natural' }[entry.mode]
    link.hash = 'rhythm=' + rhythm + '&minutes=1'
  }
  function choose(i) {
    person = factory.characters[i]
    el('personName').textContent = person.name
    el('personLine').textContent = person.line
    el('largePortrait').src = art[i]
    el('largePortrait').alt = person.name + ' · ' + person.practice
    for (const [j, b] of Array.from(el('people').children).entries())
      b.setAttribute('aria-pressed', j === i)
    lesson()
  }
  factory.characters.forEach((p, i) => {
    const b = document.createElement('button')
    b.setAttribute('aria-label', p.name)
    b.title = p.name
    const portrait = new Image()
    portrait.src = art[i]
    portrait.alt = p.name + ' portrait'
    b.append(portrait)
    b.onclick = () => choose(i)
    el('people').append(b)
  })
  day.oninput = lesson
  el('nextDay').onclick = () => {
    day.stepUp()
    lesson()
  }
  el('prevDay').onclick = () => {
    day.stepDown()
    lesson()
  }
  choose(0)
  section.hidden = false
}
companions(window.PranatmaFactory)
function android() {
  const buttons = document.querySelectorAll('[data-screen]')
  const screens = document.querySelectorAll('.device img')
  function show(i) {
    screens.forEach((img, j) => {
      img.hidden = i !== j
    })
    buttons.forEach((b, j) => b.setAttribute('aria-pressed', j === i))
  }
  buttons.forEach((b, i) => {
    b.onclick = () => show(i)
  })
  const phone = document.querySelector('.device > div')
  let point
  phone.onpointerdown = (e) => {
    point = [e.clientX, e.clientY]
    phone.setPointerCapture(e.pointerId)
  }
  phone.onpointercancel = () => {
    point = null
  }
  phone.onpointerup = (e) => {
    if (!point) return
    const dx = e.clientX - point[0]
    if (Math.abs(dx) > 45 && Math.abs(e.clientY - point[1]) < Math.abs(dx)) {
      const i = Array.from(screens).findIndex((img) => !img.hidden)
      show((i + screens.length - Math.sign(dx)) % screens.length)
    }
    point = null
  }
  const form = el('notify')
  const message = el('notice')
  const preview = location.hostname !== 'pranatma.com'
  if (preview) message.textContent = 'Preview only. No email addresses are collected.'
  form.hidden = false
  form.onsubmit = async (event) => {
    event.preventDefault()
    if (preview) {
      form.reset()
      message.textContent = 'Preview complete. Your email was not sent or saved.'
      return
    }
    const button = form.querySelector('button')
    button.disabled = true
    message.textContent = 'Saving…'
    try {
      const res = await fetch(form.action, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: el('address').value.trim() }),
        credentials: 'omit',
        referrerPolicy: 'no-referrer',
        signal: AbortSignal.timeout(10000),
      })
      if (!res.ok || (await res.json()).accepted !== true) throw Error()
      form.reset()
      message.textContent = 'You’re on the list. We’ll email you when Pranatma launches.'
    } catch {
      message.textContent = 'We couldn’t confirm your signup. Please try again later.'
    } finally {
      button.disabled = false
    }
  }
}
if (el('notify')) android()
