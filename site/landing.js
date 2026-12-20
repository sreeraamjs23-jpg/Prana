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
  const player = el('player')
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
    if (ms >= 60000) return finish()
    const out = ms % 6000 >= 3000
    say(own ? 'Your pace' : out ? 'Exhale' : 'Inhale')
    const count = own ? '' : String(3 - Math.floor((ms % 3000) / 1000))
    if (el('count').textContent !== count) el('count').textContent = count
    const left = Math.ceil((60000 - ms) / 1000) + ' seconds left'
    if (el('left').textContent !== left) el('left').textContent = left
    if (bloom)
      bloom.draw(
        own || motion.matches ? 0.54 : 0.5 - 0.5 * Math.cos((Math.PI * (ms % 6000)) / 3000),
        out && !own && !motion.matches,
        false,
      )
    frame = requestAnimationFrame(tick)
  }
  function start() {
    if (!factory || typeof player.showModal !== 'function') {
      location.href = './equal-breathing/'
      return
    }
    el('controls').hidden = false
    el('result').hidden = true
    el('pause').textContent = 'Pause'
    el('natural').hidden = false
    own = false
    el('sessionTitle').textContent = 'One minute of equal breathing'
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
      await navigator.share({ title: 'Pranatma', url: address.value })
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
