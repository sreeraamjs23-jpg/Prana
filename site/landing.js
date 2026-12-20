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
  const factory = window.PranaFactory
  if (factory)
    for (const person of factory.characters.slice(0, 3)) {
      const img = new Image()
      img.alt = ''
      img.src = factory.art(person.id, person.color)
      el('portrait').append(img)
    }
  // Preserve old web links when the app moves under /app/.
  if (/^#(path|studio|explore|discover|characters|practice=[a-z-]+|preset=-?\d+)$/.test(location.hash))
    location.replace('./app/' + location.hash)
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
  const player = el('player')
  const motion = matchMedia('(prefers-reduced-motion: reduce)')
  let bloom, clock, frame, own, record, saved
  const read = (key, fallback) => {
    try {
      return JSON.parse(localStorage.getItem(key)) ?? fallback
    } catch {
      return fallback
    }
  }
  let calm = false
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
  function status() {
    el('status').textContent =
      (record.feeling === 'Uncomfortable'
        ? 'Stop and breathe normally. Seek help for severe or persistent symptoms. '
        : '') +
      (saved ? 'Saved in My Path → History.' : 'Storage unavailable. Your entry could not be saved.')
  }
  function finish() {
    clock = null
    say('Complete')
    el('left').textContent = el('count').textContent = ''
    el('controls').hidden = true
    el('result').hidden = false
    record = {
      time: Date.now(),
      length: 60,
      id: own ? -1 : 0,
      source: 'Studio',
      rhythm: own ? 'Own pace' : '3s in · 3s out',
      free: own,
      key: 'web-' + crypto.getRandomValues(new Uint32Array(2)).join('-'),
    }
    saved = false
    try {
      const sessions = JSON.parse(localStorage.getItem('sessions') || '[]')
      const path = factory.restoreProgress(
        JSON.parse(localStorage.getItem('path') || 'null') || { version: 1, paced: !own },
      )
      const next = factory.recordDay(path, {
        id: record.key,
        day: factory.localDay(),
        seconds: 60,
        source: 'general',
      })
      if (Array.isArray(sessions)) {
        localStorage.setItem('sessions', JSON.stringify([record, ...sessions]))
        saved = true
        localStorage.setItem('path', JSON.stringify(next))
      }
    } catch {
      /* Keep completion available when storage is denied. */
    }
    status()
    el('done').focus({ preventScroll: true })
  }
  function tick(now) {
    if (!clock || clock.paused) return
    const ms = clock.sample(now)
    if (ms >= 60000) return finish()
    const out = ms % 6000 >= 3000
    say(own ? 'Your pace' : out ? 'Exhale' : 'Inhale')
    const count = own ? '' : String(3 - Math.floor((ms % 3000) / 1000))
    if (el('count').textContent !== count) el('count').textContent = count
    const left = Math.ceil((60000 - ms) / 1000) + ' seconds left'
    if (el('left').textContent !== left) el('left').textContent = left
    if (bloom)
      bloom.draw(
        own || calm || motion.matches ? 0.54 : 0.5 - 0.5 * Math.cos((Math.PI * (ms % 6000)) / 3000),
        out && !own && !calm && !motion.matches,
        false,
      )
    frame = requestAnimationFrame(tick)
  }
  function start() {
    if (!factory || typeof player.showModal !== 'function') {
      location.href = './app/#practice=minute'
      return
    }
    el('controls').hidden = false
    el('result').hidden = true
    for (const button of document.querySelectorAll('[data-feeling]'))
      button.setAttribute('aria-pressed', 'false')
    el('pause').textContent = 'Pause'
    el('natural').hidden = false
    own = read('path', {}).paced === false
    calm = !!read('preferences', {}).reduce
    if (own) el('natural').hidden = true
    el('sessionTitle').textContent = own ? 'One quiet minute' : 'One minute of equal breathing'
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
  for (const b of document.querySelectorAll('[data-feeling]'))
    b.onclick = () => {
      record.feeling = record.feeling === b.dataset.feeling ? undefined : b.dataset.feeling
      for (const other of document.querySelectorAll('[data-feeling]'))
        other.setAttribute('aria-pressed', other.dataset.feeling === record.feeling)
      try {
        const entries = JSON.parse(localStorage.getItem('sessions'))
        const index = entries.findIndex((s) => s?.key === record.key)
        if (index < 0) throw Error('Entry removed')
        entries[index] = record
        localStorage.setItem('sessions', JSON.stringify(entries))
        saved = true
      } catch {
        saved = false
      }
      status()
    }
  el('pause').onclick = () => {
    if (!clock) return
    if (!clock.paused) return pause()
    clock.resume(performance.now())
    el('pause').textContent = 'Pause'
    tick(performance.now())
  }
  el('natural').onclick = () => {
    own = true
    el('natural').hidden = true
    el('sessionTitle').textContent = 'One quiet minute'
    el('pause').focus()
  }
  el('end').onclick = el('done').onclick = stop
  player.oncancel = stop
  el('start').onclick = el('orb').onclick = start
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) pause()
  })
  window.addEventListener('blur', pause)
  window.addEventListener('pagehide', pause)
}
if (el('start')) home()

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
      await navigator.share({ title: 'Breathloom', url: address.value })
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
