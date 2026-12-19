'use strict'
const $ = (id) => document.getElementById(id)
const icon = (id) => '<svg aria-hidden="true"><use href="#' + id + '"/></svg>'
function read(key, fallback) {
  try {
    return JSON.parse(localStorage.getItem(key)) ?? fallback
  } catch {
    return fallback
  }
}
function save(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value))
  } catch {}
}
const settings = {
  light: localStorageTheme(),
  sound: 'Singing bowls',
  volume: 55,
  muted: false,
  haptic: true,
  pan: false,
  sanskrit: false,
  reduce: false,
  wave: false,
  ...read('preferences', {}),
}
function localStorageTheme() {
  try {
    return localStorage.getItem('th') === 'light'
  } catch {
    return false
  }
}
const reducedQuery = matchMedia('(prefers-reduced-motion: reduce)')
const reduced = () => settings.reduce || reducedQuery.matches
const defaults = { id: 0, pattern: [4, 0, 4, 0], target: 10, mode: 'cycles', ramp: false }
let config = read('rhythm', defaults)
// Ignore an incomplete saved draft after a storage or schema change.
if (
  !Number.isInteger(config.id) ||
  config.id < -1 ||
  config.id >= practices.length ||
  !Array.isArray(config.pattern) ||
  config.pattern.length !== 4 ||
  !config.pattern.every((n, i) => Number.isFinite(n) && n >= (i % 2 ? 0 : 1) && n <= 12) ||
  !Number.isInteger(config.target) ||
  config.target < 1 ||
  config.target > 99 ||
  !['minutes', 'cycles'].includes(config.mode)
)
  config = defaults
let draft,
  plan,
  session,
  frameId,
  tab = 'sanctuary',
  toastTimer
const savedHistory = read('sessions', [])
const historyLog = Array.isArray(savedHistory)
  ? savedHistory
      .filter(
        (record) =>
          Number.isInteger(record?.id) &&
          record.id >= -1 &&
          record.id < practices.length &&
          Number.isSafeInteger(record.time) &&
          record.time >= 0 &&
          record.time <= 8640000000000000 &&
          Number.isFinite(record.length) &&
          record.length > 0,
      )
      .slice(0, 100)
  : []
const savedHolds = read('bolt', [])
const holds = Array.isArray(savedHolds)
  ? savedHolds.filter((value) => Number.isFinite(value) && value >= 0).slice(-12)
  : []
const sheet = $('sheet')
const clock = (value) => {
  const t = Math.ceil(value)
  return Math.floor(t / 60) + ':' + String(t % 60).padStart(2, '0')
}
const technique = () => practices[config.id] || custom
const phaseNames = ['Inhale', 'Hold in', 'Exhale', 'Hold out']
const sanskrit = ['Pūraka', 'Antara kumbhaka', 'Rechaka', 'Bāhya kumbhaka']
function announce(text) {
  $('message').textContent = text
  clearTimeout(toastTimer)
  toastTimer = setTimeout(() => ($('message').textContent = ''), 2400)
}
function button(id, symbol, label) {
  const el = $(id)
  el.innerHTML = icon(symbol)
  el.title = label
  el.setAttribute('aria-label', label)
}
function content(id, value) {
  if ($(id).textContent !== value) $(id).textContent = value
}
function summary(pairs) {
  $('summary').innerHTML = pairs
    .map(([i, label]) => '<span>' + icon(i) + label + '</span>')
    .join('<i></i>')
}

// Audio is optional. Keep haptic and visual timing independent of Web Audio.
let context, master, noise
function silence() {
  if (!master) return
  master.gain.setTargetAtTime(0, context.currentTime, 0.012)
  master = null
}
function cue(step, seconds, preview = false) {
  if (!preview && settings.haptic) {
    PranaFactory.pulse(window, step.kind === 2 ? 'double' : 'single')
  }
  if (settings.muted || !settings.volume || seconds < 0.1) return
  try {
    context ??= new AudioContext()
    if (context.state === 'suspended') context.resume().catch(() => {})
    silence()
    master = context.createGain()
    master.gain.value = settings.volume / 100
    master.connect(context.destination)
    const t = context.currentTime,
      d = Math.min(seconds, 3.2)
    const freq = [392, 494, 294, 247][step.kind]
    const ocean = settings.sound === 'Ocean',
      stereo = settings.sound === 'Binaural'
    const side = settings.pan && step.nostril ? (step.nostril === 'left' ? -0.85 : 0.85) : 0
    const parts =
      settings.sound === 'Singing bowls'
        ? [
            [1, 0.22, side],
            [2.76, 0.047, side],
            [4.08, 0.021, side],
          ]
        : stereo && !side
          ? [
              [1, 0.12, -1],
              [1 + 6 / freq, 0.12, 1],
            ]
          : [[1, 0.16, side]]
    for (const [multiple, volume, pan] of parts) {
      const voice = ocean ? context.createBufferSource() : context.createOscillator()
      const gain = context.createGain(),
        panner = context.createStereoPanner()
      panner.pan.value = pan
      if (ocean) {
        if (!noise) {
          noise = context.createBuffer(1, context.sampleRate * 2, context.sampleRate)
          const data = noise.getChannelData(0)
          for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1
        }
        voice.loop = true
        voice.buffer = noise
        const filter = context.createBiquadFilter()
        filter.type = 'lowpass'
        filter.frequency.value = freq * 2
        voice.connect(filter).connect(gain)
      } else {
        voice.frequency.value = freq * multiple
        voice.connect(gain)
      }
      gain.gain.setValueAtTime(0.0001, t)
      gain.gain.exponentialRampToValueAtTime(volume, t + Math.min(ocean ? 0.55 : 0.04, d * 0.35))
      gain.gain.exponentialRampToValueAtTime(0.0001, t + d)
      gain.connect(panner).connect(master)
      voice.start(t)
      voice.stop(t + d)
    }
  } catch {
    announce('Sound unavailable. Visual guidance is still on.')
  }
}

function refreshSettings() {
  const root = document.documentElement
  if (root.classList.contains('light') !== settings.light || !$('silk').dataset.drawn) {
    root.classList.toggle('light', settings.light)
    paintOrb($('silk'), settings.light)
    $('silk').dataset.drawn = '1'
  }
  root.classList.toggle('reduce', reduced())
  for (const id of ['light', 'pan', 'haptic', 'sanskrit', 'reduce']) $(id).checked = settings[id]
  $('reduce').disabled = reducedQuery.matches
  $('reduce').checked = reduced()
  $('sound').value = settings.sound
  $('volume').value = settings.muted ? 0 : settings.volume
  const quiet = settings.muted || !settings.volume
  button('audio', quiet ? 'silent' : 'speaker', quiet ? 'Enable sound' : 'Mute sound')
  $('orb').hidden = settings.wave
  $('trace').hidden = !settings.wave
  $('visual').classList.toggle('wave', settings.wave)
  button(
    'view',
    settings.wave ? 'home' : 'wave',
    settings.wave ? 'Switch to orb view' : 'Switch to wave view',
  )
  save('preferences', settings)
  if (plan) render()
}
$('audio').onclick = () => {
  settings.muted = !settings.muted && settings.volume > 0
  if (!settings.volume) settings.volume = 55
  silence()
  refreshSettings()
  if (!settings.muted) cue({ kind: 0 }, 1, true)
}
for (const id of ['light', 'pan', 'haptic', 'sanskrit', 'reduce', 'sound', 'volume']) {
  $(id).oninput = (e) => {
    const el = e.target
    settings[id] = el.type === 'checkbox' ? el.checked : id === 'volume' ? Number(el.value) : el.value
    if (id === 'volume') {
      settings.muted = false
      if (master) master.gain.setTargetAtTime(settings.volume / 100, context.currentTime, 0.03)
    }
    if (id === 'sound') {
      settings.muted = false
      if (!settings.volume) settings.volume = 55
      cue({ kind: 0 }, 1.5, true)
    }
    refreshSettings()
  }
}
$('volume').onchange = () => cue({ kind: 0 }, 1, true)
reducedQuery.addEventListener('change', refreshSettings)
$('view').onclick = () => {
  settings.wave = !settings.wave
  refreshSettings()
}

function modal(id, title) {
  if (session && !session.timer.paused) pause()
  press = null
  cancelHold()
  for (const item of ['preferences', 'choices', 'details']) $(item).hidden = item !== id
  content('sheetTitle', title)
  sheet.showModal()
  sheet.scrollTop = 0
}
$('settings').onclick = () => modal('preferences', 'Settings')
$('dismiss').onclick = () => sheet.close()
sheet.onclick = (e) => {
  if (e.target !== sheet) return
  const box = sheet.getBoundingClientRect()
  if (e.clientX < box.left || e.clientX > box.right || e.clientY < box.top || e.clientY > box.bottom)
    sheet.close()
}
$('about').onclick = () => {
  $('details').innerHTML =
    '<p>' +
    technique().guide +
    '</p><p>' +
    caution +
    '</p><p class="note">Tap the guide to pause or resume. Hold for two seconds to end. Double-tap to dim the screen. Swipe vertically to adjust volume.</p>'
  modal('details', technique().name)
}
function presetList(container, current, select) {
  container.replaceChildren()
  practices.forEach((item, id) => {
    const el = document.createElement('button')
    el.className = 'preset'
    el.setAttribute('aria-pressed', current === id)
    el.innerHTML =
      '<span>' +
      item.name +
      '<small>' +
      item.label +
      '</small></span><span class="times">' +
      item.pattern.filter(Boolean).join(' · ') +
      '</span>'
    el.onclick = () => select(id)
    container.append(el)
  })
}
function preset(id) {
  return {
    ...defaults,
    id,
    pattern: [...practices[id].pattern],
    target: [1, 2].includes(id) ? 5 : id === 6 ? 4 : 10,
  }
}
$('picker').onclick = () => {
  presetList($('choices'), config.id, (id) => {
    sheet.close()
    apply(preset(id))
  })
  modal('choices', 'Choose practice')
}
function changeTab(next) {
  if (tab === next) return
  if (session && !session.timer.paused) pause()
  press = null
  cancelHold()
  tab = next
  for (const el of document.querySelectorAll('nav button')) {
    const match = el.dataset.tab === tab
    $(el.dataset.tab).hidden = !match
    if (match) el.setAttribute('aria-current', 'page')
    else el.removeAttribute('aria-current')
  }
  document.body.classList.toggle('inside', next !== 'sanctuary')
  if (next === 'studio') {
    draft = { ...config, pattern: [...config.pattern] }
    updateStudio()
    $('apply').textContent = session ? 'End session and use rhythm' : 'Use this rhythm'
  }
  if (next === 'practice') updateHistory()
  if (next === 'sanctuary') render()
  $(next).scrollTop = 0
}
document.querySelectorAll('nav button').forEach((b) => (b.onclick = () => changeTab(b.dataset.tab)))

// Studio edits a copy until the user applies it.
phaseNames.forEach((label, i) => {
  const row = document.createElement('label')
  row.className = 'row'
  row.innerHTML =
    label +
    '<input type="range" aria-label="' +
    label +
    '" min="' +
    (i % 2 ? 0 : 1) +
    '" max="12" step=".5"><output></output>'
  row.querySelector('input').oninput = (e) => {
    draft.id = -1
    draft.pattern[i] = Number(e.target.value)
    updateStudio()
  }
  $('sliders').append(row)
})
function updateStudio() {
  if ($('presets').dataset.active !== String(draft.id)) {
    $('presets').dataset.active = String(draft.id)
    presetList($('presets'), draft.id, (id) => {
      draft = preset(id)
      updateStudio()
    })
  }
  Array.from($('sliders').children).forEach((row, i) => {
    row.querySelector('input').value = draft.pattern[i]
    row.querySelector('output').value = draft.pattern[i] + 's'
  })
  $('target').value = draft.target
  $('ramp').checked = draft.ramp
  content('unit', draft.mode === 'cycles' ? 'Cycles' : 'Minutes')
  const estimate = buildPlan(draft)
  content(
    'estimate',
    clock(estimate.duration) + ' · ' + estimate.cycles + ' cycle' + (estimate.cycles === 1 ? '' : 's'),
  )
  content(
    'tip',
    (draft.mode === 'minutes' ? 'Finish the full cycle, even if it runs past your target. ' : '') +
      (practices[draft.id] || custom).guide +
      ' ' +
      caution,
  )
}
function target(value) {
  draft.target = Math.min(99, Math.max(1, Math.round(value) || 1))
  updateStudio()
}
$('target').onchange = (e) => target(e.target.value)
$('minus').onclick = () => target(draft.target - 1)
$('plus').onclick = () => target(draft.target + 1)
$('unit').onclick = () => {
  draft.mode = draft.mode === 'cycles' ? 'minutes' : 'cycles'
  updateStudio()
}
$('ramp').onchange = (e) => {
  draft.ramp = e.target.checked
  if (draft.ramp) draft.id = -1
  updateStudio()
}
$('apply').onclick = () => {
  apply(draft)
  changeTab('sanctuary')
}
function apply(next) {
  config = next
  save('rhythm', config)
  plan = buildPlan(config)
  content('name', technique().name)
  content('description', technique().label)
  end()
}
function updateControls() {
  const running = session && !session.timer.paused
  $('picker').disabled = !!session
  $('toggle').innerHTML =
    icon(running ? 'pause' : 'play') + (session ? (running ? 'Pause' : 'Resume') : 'Begin practice')
  button('adjust', session ? 'stop' : 'tune', session ? 'End session' : 'Adjust rhythm')
  $('visual').classList.toggle('active', !!session)
  $('visual').style.cursor = session ? 'pointer' : 'default'
}
function end() {
  cancelAnimationFrame(frameId)
  session = null
  silence()
  $('dim').hidden = true
  updateControls()
  render()
}
function finish() {
  const record = { id: config.id, time: Date.now(), length: plan.duration }
  historyLog.unshift(record)
  historyLog.splice(100)
  save('sessions', historyLog)
  end()
  $('details').innerHTML =
    '<p>' +
    technique().name +
    ' · ' +
    plan.cycles +
    (plan.cycles === 1 ? ' cycle · ' : ' cycles · ') +
    clock(plan.duration) +
    '</p><p>Let your breath return to its own pace. Take a moment to notice what has changed in your body or mind.</p><button id="done" class="primary wide">Done</button>'
  $('done').onclick = () => sheet.close()
  modal('details', 'Practice complete')
}
function start() {
  const now = performance.now()
  session = { timer: new PranaFactory.SessionClock(now), index: -1 }
  updateControls()
  tick(now)
}
function pause() {
  if (!session || session.timer.paused) return
  session.timer.pause(performance.now())
  if (session.timer.elapsed / 1000 >= plan.duration) return finish()
  cancelAnimationFrame(frameId)
  silence()
  $('dim').hidden = true
  updateControls()
  render()
}
function resume() {
  const now = performance.now()
  session.timer.resume(now)
  updateControls()
  tick(now)
}
function toggle() {
  if (!session) start()
  else if (session.timer.paused) resume()
  else pause()
}
$('toggle').onclick = toggle
$('adjust').onclick = () => (session ? end() : changeTab('studio'))

// Sample an absolute timeline instead of incrementing a timer on each frame.
function tick(now) {
  if (!session || session.timer.paused) return
  const elapsed = session.timer.sample(now) / 1000
  if (elapsed >= plan.duration) return finish()
  const index = position(plan, elapsed)
  if (index !== session.index) {
    session.index = index
    const step = plan.phases[index]
    cue(step, step.end - elapsed)
  }
  render()
  frameId = requestAnimationFrame(tick)
}
function render() {
  if (tab !== 'sanctuary') return
  const time = session ? session.timer.elapsed / 1000 : 0
  const step = plan.phases[position(plan, time)]
  const fraction = (reduced() ? Math.floor(time) : time) / plan.duration
  let label = 'Ready'
  if (session) {
    label = (settings.sanskrit ? sanskrit : phaseNames)[step.kind]
    if (step.hum) label = settings.sanskrit ? label + ' · Hum' : 'Hum out'
    if (step.nostril) label += ' ' + step.nostril
    if (session.timer.paused) label = 'Paused'
  }
  content('number', session ? String(Math.ceil(step.end - time)) : '')
  content('phase', label)
  $('phase').classList.toggle('long', label.length > 9)
  if (!session) {
    const rhythm = config.pattern
      .filter(Boolean)
      .map((n) => n + 's')
      .join(' · ')
    summary([
      ['wind', rhythm],
      ['repeat', plan.cycles + (plan.cycles === 1 ? ' cycle' : ' cycles')],
      ['clock', clock(plan.duration)],
    ])
  } else {
    const key = step.cycle + '-' + Math.ceil(plan.duration - time)
    if (session.summary !== key) {
      session.summary = key
      summary([
        ['repeat', 'Cycle ' + step.cycle + ' of ' + plan.cycles],
        ['clock', clock(plan.duration - time) + ' left'],
      ])
    }
  }
  if (settings.wave) paintTrace($('trace'), plan, time, settings.light, reduced())
  else {
    // Begin at the ready pose. A fresh session must never shrink on inhale.
    let level = 0.68
    if (session && !reduced()) {
      const breath = fullness(step, time)
      level = step.start === 0 ? 0.68 + 0.32 * breath : breath
    }
    $('silk').style.transform =
      'scale(' + (0.73 + 0.34 * level) + ') rotate(' + (level - 0.68) * 14 + 'deg)'
    $('progress').setAttribute('stroke-dashoffset', 1 - fraction)
    $('marker').setAttribute('transform', 'rotate(' + 360 * fraction + ' 200 200)')
  }
}
window.addEventListener('resize', () => render())
function background() {
  press = null
  clearTimeout(tapTimer)
  pause()
  cancelHold()
  silence()
}
PranaFactory.bindLifecycle(window, background, () => {
  if (sheet.open) sheet.close()
  else if (!$('dim').hidden) $('dim').hidden = true
  else if (tab !== 'sanctuary') changeTab('sanctuary')
  else if (session) session.timer.paused ? end() : pause()
  else return false
  return true
})
document.addEventListener('keydown', (event) => {
  if (sheet.open || event.repeat) return
  if (event.key === 'Escape') window.handleBack()
  if (event.code === 'Space' && tab === 'sanctuary' && event.target === document.body) {
    event.preventDefault()
    toggle()
  }
})

let press,
  lastTap = 0,
  tapTimer,
  holdToEnd
$('visual').onpointerdown = (e) => {
  if (!session) return
  $('visual').setPointerCapture(e.pointerId)
  press = { y: e.clientY, volume: settings.volume, moved: false, session }
  clearTimeout(holdToEnd)
  const initial = press
  holdToEnd = setTimeout(() => {
    if (press === initial && !press.moved && press.session === session) {
      press = null
      end()
      announce('Practice ended')
    }
  }, 2000)
}
$('visual').onpointermove = (e) => {
  if (!press || press.session !== session) return
  const dy = press.y - e.clientY
  if (!press.moved && Math.abs(dy) < 15) return
  press.moved = true
  settings.muted = false
  settings.volume = Math.round(Math.max(0, Math.min(100, press.volume + dy / 2)))
  if (master) master.gain.setTargetAtTime(settings.volume / 100, context.currentTime, 0.03)
  announce('Volume ' + settings.volume + '%')
}
$('visual').onpointercancel = () => {
  press = null
}
$('visual').onpointerup = () => {
  const gesture = press
  press = null
  if (!gesture || gesture.session !== session) return
  if (gesture.moved) return refreshSettings()
  const now = performance.now()
  if (lastTap && now - lastTap < 275) {
    clearTimeout(tapTimer)
    lastTap = 0
    $('dim').hidden = false
  } else {
    lastTap = now
    const wasPaused = session.timer.paused
    tapTimer = setTimeout(() => {
      if (
        gesture.session === session &&
        session.timer.paused === wasPaused &&
        tab === 'sanctuary' &&
        !sheet.open
      )
        toggle()
    }, 275)
  }
}
$('dim').onclick = () => ($('dim').hidden = true)

function updateHistory() {
  $('history').replaceChildren()
  if (!historyLog.length)
    $('history').innerHTML = '<p>Complete a practice to see your recent sessions here.</p>'
  historyLog.slice(0, 8).forEach((record) => {
    const row = document.createElement('div')
    row.className = 'row'
    const name = (practices[record.id] || custom).name
    const date = new Date(record.time).toLocaleString(undefined, {
      dateStyle: 'medium',
      timeStyle: 'short',
    })
    row.innerHTML = '<span>' + name + '<small>' + date + '</small></span>' + clock(record.length)
    $('history').append(row)
  })
  content(
    'holds',
    holds.length
      ? 'Recent holds · ' +
          holds
            .slice(-8)
            .map((x) => Number(x).toFixed(1) + 's')
            .join('  ·  ')
      : '',
  )
}
let holdTimer, holdStart
function cancelHold() {
  clearInterval(holdTimer)
  holdTimer = null
  content('hold', 'Start hold')
}
$('assessment').ontoggle = () => {
  if (!$('assessment').open) cancelHold()
}
$('hold').onclick = () => {
  if (holdTimer) {
    holds.push((performance.now() - holdStart) / 1000)
    save('bolt', holds.slice(-12))
    cancelHold()
    updateHistory()
  } else {
    holdStart = performance.now()
    content('hold', 'Stop · 0.0s')
    holdTimer = setInterval(
      () => content('hold', 'Stop · ' + ((performance.now() - holdStart) / 1000).toFixed(1) + 's'),
      100,
    )
  }
}
refreshSettings()
const widget = /^#preset=([0-3])$/.exec(location.hash)
apply(widget ? preset([5, 6, 1, 4][Number(widget[1])]) : config)
// Exported Android intents and browser fragments can select a legacy hold preset.
// Require an explicit start for those sessions, even through an old shortcut.
if (widget && !config.pattern[1] && !config.pattern[3]) start()
else if (widget) announce('This rhythm includes holds. Choose an easier practice if unsure.')
