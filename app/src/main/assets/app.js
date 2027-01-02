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
    localStorage.setItem('rev', String(++revision))
    keepCopy()
    return true
  } catch {
    return false
  }
}
// Android's own backup carries this one copy. Switched off, or after a reset, an empty one takes its place.
const { vault, keep } = PranatmaFactory
let keeping
// Rescue copies stay in the app's own folder on this phone, whatever the backup choice is.
const shelfOf = () => window.Android?.keepRescue ? { read: (slot) => window.Android.rescue(slot), write: (slot, text) => window.Android.keepRescue(slot, text) } : null
// Counts every change, so the newer of two copies can be told.
let revision = 0
function writeCopy() {
  clearTimeout(keeping)
  keeping = null
  try {
    const now = keep.readAll(localStorage)
    // Storage that was emptied from outside never replaces a good copy. Reset clears the copies itself.
    if (now.path || now.sessions) shelfOf()?.write('latest', keep.wrap(now, revision, PranatmaFactory.BUILD, Date.now()))
  } catch { /* The progress on this phone is untouched. */ }
  try {
    window.Android?.keepProgress?.(settings.backup ? vault.pack((key) => localStorage.getItem(key), Date.now()) : '{}')
  } catch { /* The progress on this phone is untouched. */ }
}
function keepCopy() {
  clearTimeout(keeping)
  keeping = setTimeout(writeCopy, 800)
}
document.addEventListener('visibilitychange', () => document.hidden && keeping && writeCopy())
// All of a copy arrives, or none of it.
function bring(copy) {
  const before = vault.KEYS.map((key) => [key, localStorage.getItem(key)])
  const put = (key, value) => (typeof value === 'string' ? localStorage.setItem(key, value) : localStorage.removeItem(key))
  try {
    for (const key of vault.KEYS) put(key, copy.data[key])
    localStorage.setItem('rev', String(++revision))
    localStorage.removeItem('schema')
    return true
  } catch {
    for (const key of vault.KEYS) localStorage.removeItem(key)
    for (const [key, value] of before) put(key, value)
    return false
  }
}
const mended = (() => {
  try {
    const state = keep.prepare(localStorage, shelfOf(), PranatmaFactory.BUILD, Date.now())
    revision = Math.max(revision, state.rev)
    return state.mended
  } catch {
    return false // Storage is denied. The app still opens.
  }
})()
// A new phone starts empty. Android has already put the copy back by the time the app first opens.
const returned = (() => {
  try {
    if (!window.Android?.keptProgress || vault.KEYS.some((key) => localStorage.getItem(key) !== null)) return false
    const copy = vault.unpack(window.Android.keptProgress())
    return !!copy && bring(copy)
  } catch {
    return false
  }
})()
const savedPath = read('path', null)
let pathChoice = PranatmaFactory.restoreProgress(savedPath)
if (savedPath && savedPath.version !== 3) save('path', pathChoice)
function storePath(changes) {
  pathChoice = PranatmaFactory.restoreProgress({ ...pathChoice, ...changes })
  save('path', pathChoice)
  journey.badge()
  tellReturn()
  tellWidget()
}
// The home screen may show a character, a day and a few counts. Nothing written or felt ever goes.
const dayNow = () => Math.min(21, pathChoice.lessons.length + (pathChoice.lessons.includes(PranatmaFactory.localDay()) ? 0 : 1))
// The lesson for a day of whichever path is being walked.
function lessonAt(id, day, path = pathChoice.path) {
  const { pathOf, pathLesson, lesson, cycleOf } = PranatmaFactory
  return pathOf(path) ? pathLesson(path, id, day) : lesson(id, day, path === pathChoice.path ? cycleOf(pathChoice) : 1, pathChoice.start)
}
let widgetTold = ''
function tellWidget() {
  if (!window.Android?.updateWidgetState) return
  const c = PranatmaFactory.characters.find((item) => item.id === pathChoice.character)
  const look = settings.theme === 'auto' ? 0 : settings.light ? 1 : 2
  const day = dayNow()
  const card = c
    ? [c.name, lessonAt(c.id, day).title, day, 21, PranatmaFactory.cycleOf(pathChoice), pathChoice.active.length, c.color, look]
    : ['', '', 1, 21, 1, 0, '#ffbf68', look]
  if (card.join() === widgetTold) return
  widgetTold = card.join()
  try {
    window.Android.updateWidgetState(...card)
  } catch { /* The home screen card stays optional. */ }
}
// Android only needs to know which moment to mention and how long to stay quiet.
function tellReturn() {
  const { moments, restDays, localDay } = PranatmaFactory
  try {
    window.Android?.setReturn?.(moments.indexOf(pathChoice.anchor) + 1, restDays(pathChoice, localDay()))
  } catch { /* Reminders stay optional. */ }
}
const anchorName = () =>
  ({ tea: 'after tea', desk: 'at my desk', sleep: 'before sleep' })[pathChoice.anchor] || pathChoice.anchor
const stored = read('preferences', {})
const initialSettings = {
  theme: 'auto',
  light: isDay(),
  sound: 'Singing bowls',
  breathSound: true,
  volume: 55,
  bed: 'auto',
  blend: '',
  depth: 55,
  voice: 'fade',
  tradition: 'calm',
  om: false,
  muted: false,
  aloud: false,
  eyes: false,
  haptic: true,
  strength: 'normal',
  tone: 'Amber',
  pan: false,
  sanskrit: false,
  holdFree: false,
  gentle: false,
  hideCount: false,
  reduce: false,
  view: 'bloom',
  card: 'dusk',
  bell: true,
  settle: null,
  closing: null,
  lengths: {},
  backup: true,
  suited: true,
}
// Everything about how a practice sounds, looks and feels. Comfort choices, such as no holds, are never touched.
const advised = ['sound', 'breathSound', 'volume', 'bed', 'blend', 'depth', 'voice', 'tradition', 'om', 'muted', 'eyes', 'haptic', 'strength', 'pan', 'sanskrit', 'hideCount', 'view', 'bell', 'settle', 'closing']
const isAdvised = () => advised.every((key) => settings[key] === initialSettings[key])
const settings = { ...initialSettings }
const playable = (c) => (settings.holdFree ? holdFree(c) : c)
const rhythmPlan = (c) => buildPlan(playable(c))
// Someone who chose silence for each breath keeps it.
if (stored.sound === 'Silent') settings.breathSound = false
for (const key of ['breathSound', 'eyes', 'muted', 'aloud', 'haptic', 'pan', 'sanskrit', 'reduce', 'bell', 'om', 'holdFree', 'gentle', 'hideCount', 'backup']) {
  if (typeof stored[key] === 'boolean') settings[key] = stored[key]
}
for (const [key, known] of Object.entries({ bed: PranatmaFactory.sounds.beds, blend: PranatmaFactory.sounds.beds, voice: PranatmaFactory.sounds.voices, tradition: PranatmaFactory.sounds.traditions }))
  if (stored[key] === '' && key.startsWith('b') || key === 'bed' && stored.bed === 'auto' || Object.keys(known).includes(stored[key])) settings[key] = stored[key]
// Everyone used to start on the tanpura alone. Those who never changed it now hear what suits each practice.
if (settings.bed === 'tanpura' && !settings.blend && !stored.suited) settings.bed = 'auto'
if (Number.isInteger(stored.depth) && stored.depth >= 0 && stored.depth <= 100) settings.depth = stored.depth
// Null follows the length of the session.
const pauses = { settle: [0, 15], closing: [5, 20] }
for (const [key, [min, max]] of Object.entries(pauses))
  if (Number.isInteger(stored[key]) && stored[key] >= min && stored[key] <= max) settings[key] = stored[key]
// Minutes a person last chose for each technique.
settings.lengths = {}
for (const { id, tags: listed } of PranatmaFactory.standalone) {
  const minutes = stored.lengths?.[id]
  if (listed && Number.isInteger(minutes) && minutes >= 1 && minutes <= 30) settings.lengths[id] = minutes
}
// Some colours open with practice days, others with finished cycles.
const milestones = { 'Moonlight Silver': 3, 'Deep Indigo': 7, 'Amber Dusk': 14 }
const cycleColours = { 'Silver Lotus': 1, 'Celestial Gold': 2 }
const unlocked = (tone) =>
  (milestones[tone] || 0) <= pathChoice.active.length && (cycleColours[tone] || 0) <= pathChoice.completed.length
const colours = {
  Amber: 'none',
  Rose: 'hue-rotate(-45deg)',
  Violet: 'hue-rotate(235deg)',
  Lagoon: 'hue-rotate(157deg)',
  Jade: 'hue-rotate(101deg)',
  'Moonlight Silver': 'grayscale(1) brightness(1.3)',
  'Deep Indigo': 'hue-rotate(216deg) saturate(1.55)',
  'Amber Dusk': 'hue-rotate(-19deg) saturate(1.6)',
  'Silver Lotus': 'hue-rotate(125deg) saturate(.45) brightness(1.3)',
  'Celestial Gold': 'hue-rotate(12deg) saturate(1.15) brightness(1.35)',
}
if (typeof stored.tone === 'string' && Object.prototype.hasOwnProperty.call(colours, stored.tone) && unlocked(stored.tone)) settings.tone = stored.tone
if (['soft', 'normal', 'strong'].includes(stored.strength)) settings.strength = stored.strength
if (Array.from($('sound').options).some((o) => o.value === stored.sound)) settings.sound = stored.sound
if (Number.isFinite(stored.volume) && stored.volume >= 0 && stored.volume <= 100)
  settings.volume = stored.volume
if (['dusk', 'dawn'].includes(stored.card)) settings.card = stored.card
if (['bloom', 'wave', 'orb'].includes(stored.view)) settings.view = stored.view
else if (typeof stored.wave === 'boolean') settings.view = stored.wave ? 'wave' : 'bloom'
// Older versions saved dark for everyone, so only a saved light theme was a real choice.
if (['auto', 'light', 'dark'].includes(stored.theme)) settings.theme = stored.theme
else if (stored.light === true || legacyLight()) settings.theme = 'light'
settings.light = lit()
function legacyLight() {
  try {
    return localStorage.getItem('th') === 'light'
  } catch {
    return false
  }
}
function isDay() {
  const hour = new Date().getHours()
  return hour >= 6 && hour < 18
}
function lit() {
  return settings.theme === 'auto' ? isDay() : settings.theme === 'light'
}
// The light never changes in the middle of a breath. Ending the session catches up.
function followDay() {
  if (session || document.hidden || settings.light === lit()) return
  settings.light = lit()
  refreshSettings()
}
let barIcons
function matchBars() {
  if (!guideReady) return
  const light = settings.light && $('dim').hidden && !document.querySelector('#arrival[open]:not(.leaving)')
  if (light === barIcons) return
  barIcons = light
  window.Android?.setThemeChrome?.(light)
}
// Android reports its bars and cutouts in CSS pixels.
window.setInsets = (...sizes) => {
  for (const [i, side] of ['top', 'right', 'bottom', 'left'].entries())
    document.documentElement.style.setProperty('--inset-' + side, (sizes[i] > 0 && sizes[i] <= 400 ? Number(sizes[i]) : 0) + 'px')
}
const reducedQuery = matchMedia('(prefers-reduced-motion: reduce)')
const recovery = new URLSearchParams(location.search).has('recovery')
document.documentElement.classList.toggle('recovery', recovery)
const reduced = () => recovery || settings.reduce || reducedQuery.matches
const defaults = { id: 0, pattern: [4, 0, 4, 0], target: 10, mode: 'cycles' }
for (const item of practices)
  if (item.entry) item.guide = PranatmaFactory.standalone.find((entry) => entry.id === item.entry).prompt
let savedRhythms = readSaved(read('savedRhythms', []))
const savedRhythm = read('rhythm', defaults)
const reviewRhythm = !validRhythm(savedRhythm)
let config = reviewRhythm ? defaults : savedRhythm
let draft,
  plan,
  session,
  frameId,
  tab = 'sanctuary',
  toastTimer
const savedHistory = read('sessions', [])
const usable = (record) =>
        Number.isInteger(record?.id) &&
        record.id >= -1 &&
        (record.id < practices.length || archivedNames[record.id]) &&
        Number.isSafeInteger(record.time) &&
        record.time >= 0 &&
        record.time <= 8640000000000000 &&
        Number.isFinite(record.length) &&
        record.length > 0 &&
        record.length <= 31 * 86400
const historyLog = Array.isArray(savedHistory) ? keep.once(savedHistory.filter(usable)) : []
// Records this version cannot show. They are written back untouched, in case another version can.
const setAside = Array.isArray(savedHistory) ? savedHistory.filter((record) => record && typeof record === 'object' && !usable(record)) : []
const saveHistory = () => save('sessions', [...historyLog, ...setAside])
plus.load()
const sheet = $('sheet')
let historySaved = true, jotted = false
const clock = (value) => {
  const t = Math.ceil(value)
  return Math.floor(t / 60) + ':' + String(t % 60).padStart(2, '0')
}
const technique = () => practices[config.id] || custom
const phaseNames = ['Inhale', 'Hold', 'Exhale', 'Pause']
const sanskrit = ['Pūraka', 'Kumbhaka', 'Rechaka', 'Bāhya']
function announce(text, time = 2400) {
  // In the player the words sit above the controls, never behind them.
  const controls = [...document.querySelectorAll('#sanctuary .lower button')].map((b) => b.getBoundingClientRect()).filter((b) => b.height)
  const beside = controls.every((b) => b.left > innerWidth / 2) // A phone on its side.
  $('message').style.bottom = !controls.length ? '' : beside ? 'calc(10px + var(--safe-bottom))' : Math.round(innerHeight - Math.min(...controls.map((b) => b.top)) + 10) + 'px'
  $('message').textContent = text
  clearTimeout(toastTimer)
  toastTimer = setTimeout(() => ($('message').textContent = ''), time)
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
function silence(fade = 0.012) {
  if (fade < 0.1) hushVoice()
  if (!master) return
  master.gain.setTargetAtTime(0, context.currentTime, fade)
  master = null
}
let feeling = false
let echo
function feel(name, strength = settings.strength) {
  if (!settings.haptic) return true
  feeling = true
  return PranatmaFactory.pulse(window, name, strength, session?.trial?.id || pathChoice.character)
}
function still() {
  clearTimeout(echo)
  if (feeling) PranatmaFactory.pulse(window, 'stop')
  feeling = false
}
const lean = (step) => settings.pan && step.nostril ? (step.nostril === 'left' ? -0.85 : 0.85) : 0
// One description of each sound, played here or by the phone while the app is out of sight.
function tone(step, d) {
  // Tuned to the character's own note, so every cue rests on the tanpura beneath it.
  const freq = sounds.pitches(sounds.tonic(session?.trial?.id || session?.entry?.character || pathChoice.character))[step.kind]
  const ocean = settings.sound === 'Ocean'
  const stereo = settings.sound === 'Binaural'
  const side = lean(step)
  // With the breath to be heard, the bowl only marks the turn.
  const soft = settings.breathSound && sounds.airOf(step) ? 0.5 : 1
  const timbres = {
    'Wind chimes': [
      [1.5, 0.105],
      [2, 0.055],
      [3, 0.03],
    ],
    'Wood bell': [
      [0.5, 0.16],
      [1.51, 0.05],
      [2.49, 0.025],
    ],
    Flute: [
      [1, 0.145],
      [1.004, 0.04],
      [2, 0.038],
      [3, 0.014],
    ],
    'Temple bell': [
      [1, 0.11],
      [2.01, 0.06],
      [2.4, 0.05],
      [3, 0.03],
      [4.2, 0.018],
    ],
    Silent: [],
    'Soft drone': [
      [0.5, 0.1],
      [0.75, 0.07],
      [1, 0.04],
    ],
  }
  const parts = (
    timbres[settings.sound]?.map(([pitch, level]) => [pitch, level, side]) ??
    (settings.sound === 'Singing bowls'
      ? [
          // Two close tones beat slowly against each other, as a hammered bowl does.
          [1, 0.15, side],
          [1 + 1.3 / freq, 0.09, side],
          [2.76, 0.047, side],
          [4.08, 0.021, side],
        ]
      : stereo && !side
        ? [
            [1, 0.12, -1],
            [1 + 6 / freq, 0.12, 1],
          ]
        : [[1, 0.16, side]])
  ).map(([pitch, level, where]) => [pitch, level * soft, where])
  return { freq, ocean, attack: Math.min(ocean ? 1.4 : settings.sound === 'Flute' ? 0.4 : settings.sound === 'Soft drone' ? 0.7 : 0.04, d * 0.35), parts }
}
const held = (step) => step.kind === 1 || step.kind === 3
const stillAfter = (step) => !!step.end && held(plan.phases[position(plan, step.end)] || {})
// Bowls ring past the end of a short breath, but never into a hold. Swells end with it.
const ring = (step, seconds) => Math.min(['Ocean', 'Flute', 'Soft drone'].includes(settings.sound) || stillAfter(step) ? seconds : seconds + 1.5, 6)
function cue(step, seconds, preview = false) {
  if (session?.entry && plan.silent) return
  if (!preview) feel(['inhale', 'hold', 'exhale', 'pause'][step.kind])
  // A hold is felt and seen, not heard.
  if (held(step)) return silence(0.05)
  if (!audible() || seconds < 0.1 || settings.sound === 'Silent') return
  try {
    context ??= new AudioContext()
    if (context.state === 'suspended') context.resume().catch(() => {})
    // The last bowl fades under the new one.
    silence(0.2)
    master = context.createGain()
    master.gain.value = settings.volume / 100
    master.connect(outlet())
    const hallway = hall()
    if (hallway) master.connect(hallway)
    const t = context.currentTime,
      d = ring(step, seconds)
    const { freq, ocean, attack, parts } = tone(step, d)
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
      gain.gain.exponentialRampToValueAtTime(volume, t + attack)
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
  root.classList.toggle('light', settings.light)
  document.querySelector('meta[name=theme-color]').content = settings.light ? '#fbf5ea' : '#0b141f'
  matchBars()
  tellWidget()
  root.classList.toggle('reduce', reduced())
  for (const id of ['breathSound', 'eyes', 'pan', 'haptic', 'sanskrit', 'reduce', 'holdFree']) $(id).checked = settings[id]
  $('theme').value = settings.theme
  $('reduce').disabled = reducedQuery.matches
  $('reduce').checked = reduced()
  $('strength').value = settings.strength
  $('strength').disabled = $('testHaptic').disabled = !settings.haptic
  $('bloom').style.filter = $('silk').style.filter = colours[settings.tone]
  $('colourButton').firstElementChild.style.filter = $('bloom').style.filter
  $('colourButton').setAttribute('aria-label', 'Bloom colour and display settings · ' + settings.tone)
  content('toneName', settings.tone)
  for (const b of $('tones').children) b.setAttribute('aria-pressed', b.dataset.tone === settings.tone)
  $('sound').value = settings.sound
  for (const id of ['bed', 'blend', 'voice', 'tradition']) $(id).value = settings[id]
  $('depth').value = settings.depth
  $('om').checked = settings.om
  for (const el of $('blend').options) el.disabled = !!el.value && el.value === settings.bed
  $('tradition').disabled = settings.voice === 'off'
  $('blend').closest('.row').hidden = settings.bed === 'auto'
  $('advise').hidden = isAdvised()
  content('adviceNote', isAdvised() ? 'In use. Voice, tanpura, bowl and touch, ready to go.' : 'Voice, tanpura, bowl and touch. Your comfort choices stay.')
  $('volume').value = settings.muted ? 0 : settings.volume
  $('paced').checked = pathChoice.paced
  $('paced').disabled = $('holdFree').disabled = !!session
  $('quiet').checked = pathChoice.quiet
  for (const id of ['volume', 'audio', 'sound', 'breathSound', 'pan', 'bed', 'blend', 'depth', 'voice', 'tradition', 'om', 'hearSound']) $(id).disabled = pathChoice.quiet
  showSound()
  syncView()
  save('preferences', settings)
  if (plan) render()
  bed.sync()
}
function showSound() {
  const on = sounding(), why = wantsSound() ? phoneQuiet() : ''
  button('audio', on ? 'speaker' : 'silent', on ? 'Mute sound' : why === 'silent' ? 'Phone is on silent. Play sound anyway' : why ? 'Media volume is off' : 'Enable sound')
  if (pathChoice.quiet) button('audio', 'silent', 'Quiet practice enabled in Settings')
}
$('quiet').onchange = () => {
  hush()
  silence()
  storePath({ quiet: $('quiet').checked })
  refreshSettings()
}
$('paced').onchange = () => {
  if (session) return
  storePath({ paced: $('paced').checked })
  refreshSettings()
}
$('holdFree').onchange = () => {
  if (session) return
  settings.holdFree = $('holdFree').checked
  plan = rhythmPlan(config)
  refreshSettings()
}
$('audio').onclick = () => {
  const why = phoneQuiet()
  if (why === 'zero' && wantsSound()) return announce('Media volume is off. Turn it up to hear the guide.', 5000)
  hush()
  settings.muted = sounding()
  // On a silent phone the speaker is the one switch for hearing practices anyway.
  if (why === 'silent') settings.aloud = !settings.muted
  if (!settings.volume) settings.volume = 55
  silence()
  refreshSettings()
  if (session) tellSession()
  if (settings.muted) return
  if (why === 'silent') announce('Practices now play on a silent phone. Tap the speaker to stop.', 5000)
  cue({ kind: 0 }, 1, true)
}
for (const [id, names, none] of [['bed', { auto: 'Suits the practice', ...sounds.beds }, 'None'], ['blend', sounds.beds, 'Nothing else'], ['voice', sounds.voices], ['tradition', sounds.traditions]])
  $(id).innerHTML = (none ? `<option value="">${none}</option>` : '') + Object.entries(names).map(([value, item]) => `<option value="${value}">${item.name || item}</option>`).join('')
content('voiceNote', sounds.clips.some((file) => file.startsWith('voice/')) ? 'Soft words that step back as you settle' : 'No recording yet, so a short thought is shown')
$('hearSound').onclick = () => {
  const why = phoneQuiet()
  settings.muted = false
  if (why === 'silent') settings.aloud = true
  content('soundNote', why === 'zero' ? 'Media volume is off. Turn it up to hear this' : why ? 'Practices now play on a silent phone. The speaker button stops them' : 'One slow breath with these choices')
  if (!settings.volume) settings.volume = 55
  refreshSettings()
  bed.preview()
}
$('advise').onclick = () => {
  hush()
  for (const key of advised) settings[key] = initialSettings[key]
  silence()
  refreshSettings()
  $('hearSound').focus()
}
document.addEventListener('visibilitychange', () => {
  showSound()
  bed.sync()
})
sheet.addEventListener('close', () => bed.quiet())
$('soundCredits').onclick = () => {
  $('details').innerHTML = '<p>Breaths, drones, nature sounds and chimes are drawn by the app. These recordings were given to everyone by the people who made them. The spoken voice is computer-made, with ElevenLabs.</p><ul class="credits">' +
    sounds.credits.map((c) => `<li><strong>${c.title}</strong><span>${c.author} · ${c.license}</span><small>${c.url}</small></li>`).join('') + '</ul><p class="note">CC0 1.0 is a public domain dedication. Both were shortened, faded and levelled.</p>'
  sheet.close()
  modal('details', 'Audio credits')
}
for (const id of ['breathSound', 'eyes', 'theme', 'pan', 'haptic', 'sanskrit', 'reduce', 'sound', 'volume', 'bed', 'blend', 'depth', 'voice', 'tradition', 'om']) {
  $(id).oninput = (e) => {
    const el = e.target
    settings[id] = el.type === 'checkbox' ? el.checked : id === 'volume' || id === 'depth' ? Number(el.value) : el.value
    if (id === 'volume') {
      if (settings.volume === 0) hush()
      settings.muted = false
      if (master) master.gain.setTargetAtTime(settings.volume / 100, context.currentTime, 0.03)
      air.volume(settings.volume / 100)
    }
    if (id === 'bed' && settings.blend === settings.bed) settings.blend = ''
    if (id === 'theme') settings.light = lit()
    if (id === 'sound') {
      settings.muted = false
      if (!settings.volume) settings.volume = 55
      cue({ kind: 0 }, 1.5, true)
    }
    refreshSettings()
    if (id === 'bed' || id === 'blend' || id === 'breathSound') bed.preview()
  }
}
function showColours() {
  for (const [tone, filter] of Object.entries(colours)) {
    if (!unlocked(tone) || $('tones').querySelector('[data-tone="' + tone + '"]')) continue
    const b = document.createElement('button')
    b.dataset.tone = tone
    b.setAttribute('aria-label', tone)
    b.setAttribute('aria-pressed', settings.tone === tone)
    b.title = tone
    const swatch = document.createElement('span')
    swatch.style.filter = filter
    b.append(swatch)
    b.onclick = () => {
      settings.tone = tone
      if (settings.view === 'wave') settings.view = 'bloom'
      refreshSettings()
    }
    $('tones').append(b)
  }
}
showColours()
$('strength').onchange = () => {
  settings.strength = $('strength').value
  refreshSettings()
  testVibration()
}
// A ruler that slides under a fixed needle. Scrolling is native, so it stays smooth on slow phones.
// The hidden range input keeps the value, the keyboard and TalkBack.
const TICK = 10
function dial(input, major = 2) {
  const min = Number(input.min),
    step = Number(input.step),
    last = Math.round((Number(input.max) - min) / step)
  const box = document.createElement('div')
  const scale = document.createElement('div')
  box.className = 'dial'
  scale.className = 'scale'
  scale.setAttribute('aria-hidden', 'true')
  scale.innerHTML = Array.from({ length: last + 1 }, (_, i) => (i % major ? '<i></i>' : '<i class="whole"></i>')).join('')
  input.replaceWith(box)
  box.append(input, scale)
  const ticks = scale.children
  let at = -9,
    hand = false,
    drag = null,
    idle
  function mark(i) {
    if (i === at) return
    for (const k of [at - 1, at, at + 1]) if (ticks[k]) ticks[k].classList.remove('on', 'near')
    at = i
    for (const k of [i - 1, i, i + 1]) if (ticks[k]) ticks[k].classList.add(k === i ? 'on' : 'near')
  }
  scale.sync = () => {
    const i = Math.round((Number(input.value) - min) / step)
    mark(i)
    if (!scale.clientWidth || Math.round(scale.scrollLeft / TICK) === i) return
    hand = false
    scale.scrollLeft = i * TICK
  }
  // Only a person's own slide changes the value. Layout and restored scroll positions never do.
  scale.onscroll = () => {
    if (!hand) return
    clearTimeout(idle)
    idle = setTimeout(() => (hand = drag !== null), 300)
    const i = Math.min(last, Math.max(0, Math.round(scale.scrollLeft / TICK)))
    if (i === at) return
    mark(i)
    input.value = String(min + i * step)
    feel(i % major === 0 ? 'notch' : 'tick')
    input.dispatchEvent(new Event('input', { bubbles: true }))
  }
  scale.addEventListener('wheel', () => (hand = true), { passive: true })
  scale.onpointerdown = (e) => {
    hand = true
    if (e.pointerType !== 'mouse') return
    drag = { x: e.clientX, from: scale.scrollLeft }
    scale.setPointerCapture(e.pointerId)
    scale.classList.add('dragging')
  }
  scale.onpointermove = (e) => {
    if (drag) scale.scrollLeft = drag.from + drag.x - e.clientX
  }
  scale.onpointerup = scale.onpointercancel = (e) => {
    if (!drag) return
    const tap = Math.abs(e.clientX - drag.x) < 3
    drag = null
    scale.classList.remove('dragging')
    const middle = scale.getBoundingClientRect().left + scale.clientWidth / 2
    const goal = tap ? at + Math.round((e.clientX - middle) / TICK) : Math.round(scale.scrollLeft / TICK)
    scale.scrollTo({ left: goal * TICK, behavior: reduced() ? 'auto' : 'smooth' })
  }
  scale.sync()
}
function syncDials() {
  for (const scale of document.querySelectorAll('.scale')) scale.sync()
}

// One highlight slides between choices with a soft stretch. It only animates a transform,
// so the browser can run it apart from the page's own work.
function glide(box) {
  const on = box.querySelector('[aria-current], [aria-pressed="true"]')
  let blob = box.querySelector('.blob')
  if (!on && blob) blob.remove()
  if (!on || !on.offsetWidth) return
  const fresh = !blob
  if (fresh) {
    blob = document.createElement('span')
    blob.className = 'blob'
    blob.setAttribute('aria-hidden', 'true')
    box.prepend(blob)
  }
  const was = fresh ? null : blob.getBoundingClientRect()
  const x = on.offsetLeft,
    w = on.offsetWidth
  const place = `translate(${x}px, ${on.offsetTop}px)`
  const same = blob.style.transform === place && blob.style.width === w + 'px'
  if (same) return
  for (const old of blob.getAnimations ? blob.getAnimations() : []) old.cancel()
  Object.assign(blob.style, { width: w + 'px', height: on.offsetHeight + 'px', transform: place })
  if (!was || !was.width || reduced() || !blob.animate || !blob.getAnimations || box.dataset.settling) return
  const now = blob.getBoundingClientRect()
  const from = was.left - now.left
  const rise = was.top - now.top
  if (Math.abs(from) < 2 && Math.abs(rise) < 2) return
  const way = Math.sign(-from)
  const reach = Math.min(1.55, 1 + Math.abs(from) / w / 2)
  const at = (shift, sx, sy, up = 0) => `translate(${x + shift}px, ${on.offsetTop + rise * up}px) scale(${sx.toFixed(3)}, ${sy})`
  blob.animate(
    [
      { transform: at(from, was.width / w, 1, 1), easing: 'cubic-bezier(.4,0,.6,1)' },
      { transform: at((from + w - w * reach) / 2, reach, 0.86, 0.5), offset: 0.36, easing: 'cubic-bezier(.2,.6,.4,1)' },
      { transform: at(way * 5 + w * 0.035, 0.93, 1.05), offset: 0.68, easing: 'ease-in-out' },
      { transform: at(way * -1.5 - w * 0.01, 1.02, 0.985), offset: 0.86, easing: 'ease-in-out' },
      { transform: place },
    ],
    { duration: 480 },
  )
}
const resized = window.ResizeObserver && new ResizeObserver((entries) => {
  for (const { target: box } of entries) {
    // A change of width or a page just shown places the highlight without a slide.
    if (box.dataset.width === String(box.offsetWidth)) continue
    box.dataset.width = String(box.offsetWidth)
    box.dataset.settling = 'yes'
    glide(box)
    delete box.dataset.settling
  }
})
function gliding(box) {
  box.classList.add('glide')
  if (resized) resized.observe(box)
  glide(box)
  new MutationObserver(() => glide(box)).observe(box, { attributes: true, subtree: true, attributeFilter: ['aria-current', 'aria-pressed'] })
}
for (const box of document.querySelectorAll('nav, #views, .segments, .tray')) gliding(box)
document.addEventListener('change', (e) => {
  if (e.target.type !== 'checkbox' || reduced()) return
  e.target.classList.remove('wobble')
  void e.target.offsetWidth
  e.target.classList.add('wobble')
})
let step5 = Math.round(settings.volume / 5)
$('volume').addEventListener('input', () => {
  const now = Math.round(Number($('volume').value) / 5)
  if (now !== step5) feel(now % 4 ? 'tick' : 'notch')
  step5 = now
})
function testVibration() {
  still()
  if (!settings.haptic) return
  const works = feel('inhale')
  content('hapticNote', works ? '' : 'This device can’t vibrate right now')
  if (!works) return
  echo = setTimeout(() => feel('exhale'), 1100)
}
$('testHaptic').onclick = testVibration
sheet.addEventListener('close', still)
$('volume').onchange = () => cue({ kind: 0 }, 1, true)
if (reducedQuery.addEventListener) reducedQuery.addEventListener('change', refreshSettings)
else reducedQuery.addListener(refreshSettings)
let simpleGuide = recovery
let guideReady = false
let compact = navigator.hardwareConcurrency <= 4 || navigator.deviceMemory <= 2
function simplify() {
  simpleGuide = true
  syncView()
  announce('Simple guide active. Follow the words and count.')
}
for (const id of ['silk', 'trace', 'bloom'])
  $(id).addEventListener('contextlost', simplify)
let bloom,
  orb,
  guideSize = 0,
  idleFrame,
  slowFrames = 0
const views = document.querySelectorAll('[data-view]')
for (const el of views)
  el.onclick = () => {
    settings.view = el.dataset.view
    refreshSettings()
  }
$('night').onclick = () => {
  $('dim').hidden = false
  matchBars()
  $('dim').focus()
}
function syncView() {
  cancelAnimationFrame(idleFrame)
  const free = session?.entry
    ? session.own || plan.mode === 'natural'
    : (session?.free ?? !pathChoice.paced)
  $('visual').classList.toggle('simple', simpleGuide)
  if (simpleGuide) {
    $('views').hidden = true
    $('orb').hidden = false
    $('trace').hidden = $('bloom').hidden = $('silk').hidden = true
    $('visual').classList.remove('wave')
    return
  }
  $('views').hidden = free
  const wave = settings.view === 'wave' && !free && !session?.own
  $('orb').hidden = wave
  $('trace').hidden = !wave
  $('visual').classList.toggle('wave', wave)
  $('visual').classList.toggle('orbView', !$('silk').hidden)
  $('silk').hidden = !['orb','classic'].includes(settings.view) && !((free || session?.own) && settings.view === 'wave')
  $('bloom').hidden = settings.view !== 'bloom'
  for (const el of views) el.setAttribute('aria-pressed', el.dataset.view === settings.view)
}
function paintBloom(level, out, glint = 0) {
  if (simpleGuide || !guideReady) return
  try {
    if (!bloom) {
      bloom = new PranatmaFactory.Bloom($('bloom'))
      bloom.resize(guideSize || $('visual').clientHeight, compact)
    }
    bloom.draw(level, out, settings.light, glint)
  } catch {
    settings.view = 'classic'
    syncView()
    announce('Bloom unavailable. Using the backup guide.')
    render()
  }
}
function welcome(now) {
  if (session || tab !== 'sanctuary' || settings.view !== 'bloom' || reduced() || sheet.open) return
  const t = Math.max(0, (now - arrival) / 1700)
  paintBloom(0, false, t)
  if (t < 1) idleFrame = requestAnimationFrame(welcome)
}

function modal(id, title) {
  if (session && !session.timer.paused) pause()
  cancelGesture()
  for (const item of ['preferences', 'choices', 'details', 'presets']) $(item).hidden = item !== id
  content('sheetTitle', title)
  sheet.showModal()
  syncDials()
  for (const box of $(id).querySelectorAll('.tray:not(.glide)')) gliding(box)
  sheet.scrollTop = 0
}
function selectPage(button) {
  for (const option of button.parentElement.querySelectorAll('[data-page]')) {
    option.setAttribute('aria-pressed', option === button)
    $(option.dataset.page).hidden = option !== button
  }
  const scroller = button.closest('.scroll, dialog')
  if (scroller) scroller.scrollTop = 0
}
document.addEventListener('click', (e) => {
  const b = e.target.closest('[data-page]')
  if (b) selectPage(b)
})
$('colourButton').onclick = () => {
  selectPage($('displayPage'))
  modal('preferences', 'Settings')
}
$('settings').onclick = () => {
  selectPage($('comfortPage'))
  modal('preferences', 'Settings')
}
$('closeGuide').onclick = () => changeTab('explore')
$('closeRhythm').onclick = () => changeTab(editorOrigin)
$('pickRhythm').onclick = () => modal('presets', 'Choose a rhythm')
$('dismiss').onclick = () => sheet.close()
sheet.onclick = (e) => {
  if (e.target !== sheet) return
  const box = sheet.getBoundingClientRect()
  if (e.clientX < box.left || e.clientX > box.right || e.clientY < box.top || e.clientY > box.bottom)
    sheet.close()
}
function practiceInstructions() {
  if (session?.entry) return session.entry.prompt
  if (session?.trial)
    return 'Settle in. Take three easy breaths. Stop whenever you need to.'
  const free = session?.entry
    ? session.own || plan.mode === 'natural'
    : (session?.free ?? !pathChoice.paced)
  if (!session?.natural) {
    if (config.id === 1 || (config.id === 2 && !pathChoice.quiet)) return technique().guide
    if (!free && config.id !== 2) return technique().guide
  }
  return 'Let your breath move as it likes. There is no count to match.'
}
$('about').onclick = () => {
  $('details').innerHTML =
    '<p>' +
    (!session
      ? 'My Rhythm is for a rhythm you choose. Tap the title for a technique or the sliders to set your timing. Completed sessions go to My Path → Journey.</p><p>'
      : '') +
    practiceInstructions() +
    '</p><p>' +
    caution +
    '</p><p class="note">Tap the guide to pause or resume. Swipe across a counted guide to switch views. Tap the moon to dim or the square to end.' +
    (pathChoice.quiet ? '' : ' Swipe vertically to adjust volume.') +
    '</p>'
  modal('details', $('name').textContent)
}
function presetList(container, current, select) {
  container.textContent = ''
  practices.forEach((item, id) => {
    const el = document.createElement('button')
    el.className = 'preset'
    el.setAttribute('aria-pressed', current === id)
    el.innerHTML =
      '<span>' +
      item.name +
      '<small>' +
      (pathChoice.quiet && id === 2 ? 'Quiet exhale' : item.label) +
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
    target: holds(practices[id].pattern) ? 4 : practices[id].alternate || practices[id].hum ? 5 : 10,
  }
}
$('picker').onclick = () => choosePractice(false)
function choosePractice(retired) {
  presetList($('choices'), config.id, (id) => {
    sheet.close()
    apply(preset(id))
  })
  if (retired) {
    const note = document.createElement('p')
    note.textContent =
      'This saved rhythm is no longer supported. Choose equal breathing for a gentle start. Rhythms with three or four counts include holds.'
    $('choices').prepend(note)
  }
  modal('choices', 'Choose practice')
}
let editorOrigin = 'sanctuary'
function changeTab(next) {
  if (tab === next) {
    if (next === 'practice') selectPage($('showToday'))
    if (next === 'explore') selectPage($('showTechniques'))
    return
  }
  const previous = tab
  if (next === 'studio') editorOrigin = previous
  $('guidePage').hidden = next !== 'guidePage'
  if (session && !session.timer.paused) pause()
  cancelGesture()
  tab = next
  $('studio').hidden = next !== 'studio'
  for (const el of document.querySelectorAll('nav button')) {
    const match = el.dataset.tab === tab
    $(el.dataset.tab).hidden = !match
    if (
      match ||
      (tab === 'guidePage' && el.dataset.tab === 'explore') ||
      (tab === 'studio' && el.dataset.tab === 'sanctuary')
    )
      el.setAttribute('aria-current', 'page')
    else el.removeAttribute('aria-current')
  }
  document.body.classList.toggle('inside', next !== 'sanctuary')
  if (next === 'studio') {
    $('presets').removeAttribute('data-active')
    draft = { ...config, pattern: [...config.pattern] }
    editing = null
    updateStudio()
    $('apply').textContent = session ? 'End session and use rhythm' : 'Use this rhythm'
  }
  if (next === 'practice') {
    trail.home()
    updateHistory()
  }
  if (next === 'explore') {
    const fromChild = ['guidePage', 'studio', 'sanctuary'].includes(previous)
    const group =
      fromChild && $('showMoments')?.getAttribute('aria-pressed') === 'true'
        ? 'moments'
        : 'techniques'
    trail.explore(group)
  }
  if (next === 'sanctuary') render()
  $(next).scrollTop = 0
}
document.querySelectorAll('nav button').forEach((b) => (b.onclick = () => changeTab(b.dataset.tab)))

// Studio edits a copy until the user applies it.
phaseNames.forEach((label, i) => {
  const row = document.createElement('label')
  const [min, max] = ranges[i]
  const name = ['Inhale', 'Hold in', 'Exhale', 'Hold out'][i]
  row.className = 'row'
  row.innerHTML = `<span>${name}</span><input type="range" aria-label="${name}, ${sanskrit[i]}" min="${min}" max="${max}" step="0.5"><output></output>`
  row.querySelector('input').oninput = (e) => {
    draft.id = -1
    draft.pattern[i] = Number(e.target.value)
    draft.target = Math.min(draft.target, limit(draft))
    updateStudio()
  }
  $('sliders').append(row)
  dial(row.querySelector('input'))
})
function updateStudio() {
  if ($('presets').dataset.active !== String(draft.id)) {
    $('presets').dataset.active = String(draft.id)
    presetList($('presets'), draft.id, (id) => {
      sheet.close()
      draft = preset(id)
      updateStudio()
    })
  }
  $('pickRhythm').innerHTML = '<span>' + (practices[draft.id] || custom).name + '</span>' + icon('down')
  content(
    'paceNotice',
    pathChoice.paced ? '' : 'Counts are off. Turn them on in Settings to use this rhythm.',
  )
  Array.from($('sliders').children).forEach((row, i) => {
    row.querySelector('input').value = draft.pattern[i]
    row.querySelector('output').value = draft.pattern[i] || 'Off'
  })
  syncDials()
  content('advice', settings.holdFree && holds(draft.pattern) ? 'Hold-free mode is on in Settings, so the holds are skipped.' : advice(draft.pattern))
  content('keepRhythm', editing ? 'Save changes' : 'Save to my rhythms')
  if (shownRhythms !== savedRhythms) savedStrip($('savedStrip'), (shownRhythms = savedRhythms))
  $('target').value = draft.target
  content('unit', draft.mode === 'cycles' ? 'Cycles' : 'Minutes')
  $('target').max = limit(draft)
  const estimate = rhythmPlan(draft)
  content(
    'estimate',
    clock(estimate.duration) + ' · ' + estimate.cycles + ' cycle' + (estimate.cycles === 1 ? '' : 's'),
  )
  content(
    'tip',
    (!pathChoice.paced ? 'Counts are off. Turn them on in Settings to use this rhythm. ' : '') +
      (draft.mode === 'minutes' ? 'Finish the full cycle, even if it runs past your target. ' : '') +
      (pathChoice.quiet && draft.id === 2
        ? 'Breathe gently without humming.'
        : (practices[draft.id] || custom).guide) +
      ' ' +
      caution,
  )
}
function target(value) {
  draft.target = Math.min(limit(draft), Math.max(1, Math.round(value) || 1))
  updateStudio()
}
$('target').onchange = (e) => target(e.target.value)
$('minus').onclick = () => target(draft.target - 1)
$('plus').onclick = () => target(draft.target + 1)
$('unit').onclick = () => {
  draft.mode = draft.mode === 'cycles' ? 'minutes' : 'cycles'
  target(draft.target)
}
$('apply').onclick = () => {
  apply(draft)
  changeTab('sanctuary')
}
// Saved rhythms. Names are the person's own words, so they only ever reach the page as text.
let editing = null
let shownRhythms = null
function storeRhythms(next) {
  savedRhythms = readSaved(next)
  if (!save('savedRhythms', savedRhythms)) announce('Storage is unavailable or full. Kept until you close the app.')
}
const newKey = () => Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 10)
const favouritesFirst = (list) => [...list].sort((a, b) => Number(b.pinned) - Number(a.pinned))
// One breath drawn to scale: a rise, a level hold, a fall and a level pause.
function breathLine([a, b, c, d]) {
  const x = (seconds) => (2 + (seconds * 30) / (a + b + c + d)).toFixed(1)
  const curve = (from, to, y0, y1) => `C${x((from + to) / 2)} ${y0} ${x((from + to) / 2)} ${y1} ${x(to)} ${y1}`
  return `<svg class="breath" aria-hidden="true" viewBox="0 0 34 18"><path d="M2 15${curve(0, a, 15, 3)}H${x(a + b)}${curve(a + b, a + b + c, 3, 15)}H32"/></svg>`
}
function savedStrip(box, list) {
  box.textContent = ''
  box.hidden = !list.length
  for (const item of favouritesFirst(list)) {
    const b = document.createElement('button')
    b.className = 'chip'
    b.dataset.launch = item.key
    b.innerHTML = breathLine(item.pattern)
    const label = document.createElement('span')
    label.textContent = item.name
    b.append(label)
    b.setAttribute('aria-label', 'Begin ' + item.name)
    b.onclick = () => launchSaved(item)
    box.append(b)
  }
}
// Choosing a saved rhythm is an explicit choice, so its counts are shown even when counts are off.
function launchSaved(item) {
  if (trail.blocked()) return
  if (sheet.open) sheet.close()
  apply(item)
  changeTab('sanctuary')
  start(null, false)
  session.title = item.name
  render()
}
function nameRhythm(item, rhythm) {
  $('details').innerHTML = `<label class="field">Name<input id="rhythmName" maxlength="40" autocomplete="off" placeholder="Evening wind down"></label>
    <div class="tray two" id="rhythmTag" role="group" aria-label="Category">${tags.map((t) => `<button data-tag="${t}">${t}</button>`).join('')}</div>
    <p class="note" id="rhythmNote" role="status">Stays on this device. Reset local data removes it.</p>
    <button id="storeRhythm" class="primary wide">Save</button>`
  const input = $('rhythmName')
  let chosen = item?.tag || 'Calm'
  input.value = item?.name || ''
  const mark = () => {
    for (const b of $('rhythmTag').children) b.setAttribute('aria-pressed', b.dataset.tag === chosen)
  }
  for (const b of $('rhythmTag').children)
    b.onclick = () => {
      chosen = b.dataset.tag
      mark()
    }
  mark()
  $('storeRhythm').onclick = () => {
    if (!input.value.trim()) {
      content('rhythmNote', 'Give it a name first.')
      return input.focus()
    }
    const entry = { ...rhythm, key: item?.key || newKey(), name: input.value, tag: chosen, pinned: !!item?.pinned }
    storeRhythms(item ? savedRhythms.map((r) => (r.key === item.key ? entry : r)) : [entry, ...savedRhythms])
    editing = null
    sheet.close()
    if (tab === 'studio') updateStudio()
    if (tab === 'explore') trail.explore('techniques')
  }
  modal('details', item ? 'Edit rhythm' : 'Save this rhythm')
}
$('keepRhythm').onclick = () => {
  if (!editing && savedRhythms.length >= SAVED_MAX) return announce('You have 50 saved rhythms. Delete one to save another.')
  nameRhythm(editing, { id: draft.id, pattern: [...draft.pattern], target: draft.target, mode: draft.mode })
}
function manageSaved(item) {
  if (trail.blocked()) return
  $('details').innerHTML = `<p id="savedLine"></p><p class="note">${advice(playable(item).pattern)}</p>
    <button class="primary wide begin" id="beginSaved">${icon('play')}Begin</button>
    <div class="options"><button class="chip" id="pinSaved" aria-pressed="${item.pinned}">${item.pinned ? '✦ Favourite' : 'Favourite'}</button><button class="chip" id="editSaved">Edit</button><button class="chip" id="copySaved">Duplicate</button><button class="chip" id="deleteSaved">Delete</button></div>
    <p class="note">Favourites also appear on Today.</p>`
  const length = rhythmPlan(item)
  content('savedLine', PranatmaFactory.timing(playable(item).pattern) + ' · ' + item.tag + ' · ' + clock(length.duration))
  const change = (next) => {
    storeRhythms(next)
    sheet.close()
    trail.explore('techniques')
  }
  $('beginSaved').onclick = () => launchSaved(item)
  $('pinSaved').onclick = () => change(savedRhythms.map((r) => (r.key === item.key ? { ...r, pinned: !r.pinned } : r)))
  $('editSaved').onclick = () => {
    sheet.close()
    changeTab('studio')
    draft = { id: item.id, pattern: [...item.pattern], target: item.target, mode: item.mode }
    editing = item
    updateStudio()
  }
  $('copySaved').onclick = (e) => {
    if (savedRhythms.length >= SAVED_MAX) return (e.target.textContent = 'List is full')
    const name = Array.from(item.name).slice(0, 35).join('') + ' copy'
    const at = savedRhythms.findIndex((r) => r.key === item.key) + 1
    change([...savedRhythms.slice(0, at), { ...item, key: newKey(), name, pinned: false }, ...savedRhythms.slice(at)])
  }
  $('deleteSaved').onclick = (e) => {
    if (e.target.dataset.sure) return change(savedRhythms.filter((r) => r.key !== item.key))
    e.target.dataset.sure = 'yes'
    e.target.textContent = 'Tap again to delete'
  }
  modal('details', item.name)
}
function apply(next) {
  config = { id: next.id, pattern: [...next.pattern], target: next.target, mode: next.mode }
  save('rhythm', config)
  plan = rhythmPlan(config)
  content('name', technique().name)
  content('description', technique().label)
  end()
}
// Settling and the closing rest can both be cut short. Counted breaths use own pace instead.
function transition() {
  if (!session?.entry || session.own || session.timer.paused || !plan.restart) return ''
  const step = plan.phases[position(plan, session.timer.elapsed / 1000)]
  if (step === plan.phases[plan.phases.length - 1]) return 'Finish now'
  return step.cue === 'Settle' && plan.mode !== 'natural' ? 'Start now' : ''
}
function updateChips() {
  const skip = transition()
  if (skip) content('skipStep', skip)
  $('skipStep').hidden = !skip
  const counted = !skip && session && !session.free && !session.trial && plan.mode !== 'natural' && !session.own
  $('letGo').hidden = !counted
  const step = counted && plan.phases[position(plan, session.timer.elapsed / 1000)]
  $('stepDown').hidden = !step || step.kind === 4 || !stepDown(step.pattern || plan.pattern)
  $('hideCount').hidden = !session || session.timer.paused || session.trial || session.free || session.own || plan.mode === 'natural'
  content('hideCount', settings.hideCount ? 'Show count' : 'Hide count')
  document.body.classList.toggle('uncounted', !!session && settings.hideCount)
}
$('hideCount').onclick = () => {
  settings.hideCount = !settings.hideCount
  save('preferences', settings)
  updateChips()
}
$('stepDown').onclick = () => {
  const now = performance.now()
  if (!session || session.free || session.trial || session.own || now < session.guard) return
  if (!session.timer.paused) session.timer.sample(now)
  const eased = (plan.parts ? PranatmaFactory.flows.easeFlow(plan, session.timer.elapsed / 1000, stepPlan) : stepPlan(plan, session.timer.elapsed / 1000))
  if (!eased) return
  cancelAnimationFrame(frameId)
  hush()
  still()
  silence()
  plan = eased
  session.eased = true
  session.index = -1
  session.summary = ''
  // The chips move under the finger, so ignore the second half of a double tap.
  session.guard = now + 600
  if (settings.voice !== 'off' && settings.tradition !== 'pure') say('voice/ease_1.opus')
  announce('Easier now · ' + PranatmaFactory.timing(plan.pattern))
  updateControls()
  if (session.timer.paused) resume()
  else tick(now)
}
$('skipStep').onclick = () => {
  const action = transition()
  if (!action) return
  const now = performance.now()
  if (action === 'Finish now') {
    session.timer.sample(now)
    session.length = session.timer.elapsed / 1000
    return finish()
  }
  cancelAnimationFrame(frameId)
  hush()
  plan = plan.restart()
  session.timer = new PranatmaFactory.SessionClock(now)
  session.index = -1
  // "Use my own pace" takes this button's place. Ignore the second half of a double tap.
  session.guard = now + 600
  updateControls()
  tick(now)
  $('toggle').focus({ preventScroll: true })
}
function updateControls() {
  syncView()
  const running = session && !session.timer.paused
  $('picker').disabled = !!session
  $('identity').disabled = !!session
  document.body.classList.toggle('immersive', !!session)
  document.body.classList.toggle('running', !!running)
  updateChips()
  document.body.classList.toggle('scheduled', !!session?.entry)
  $('pathCard').disabled = !!session
  $('completeFree').hidden = !session?.free || session.timer.paused
  content('completeFree', session?.trial ? 'Three breaths done' : 'Finish practice')
  document.body.classList.toggle('trial', !!session?.trial)
  $('visual').classList.toggle('free', !!session?.free)
  $('toggle').classList.toggle('begin', !session)
  $('toggle').innerHTML =
    icon(running ? 'pause' : 'play') + (session ? (running ? 'Pause' : 'Resume') : 'Begin practice')
  button('adjust', session ? 'stop' : 'tune', session ? 'End session' : 'Adjust rhythm')
  $('visual').classList.toggle('active', !!session)
  $('visual').style.cursor = session ? 'pointer' : 'default'
  bed.sync()
  jotSession()
  tellSession()
}
function end() {
  cancelGesture()
  cancelAnimationFrame(frameId)
  hush()
  still()
  if (session) plan = rhythmPlan(config)
  session = null
  silence()
  air.stop()
  bed.sync(1.5)
  $('dim').hidden = true
  matchBars()
  followDay()
  updateControls()
  render()
}
// What History will say about the open practice, apart from when it ended and how long it took.
function sketch() {
  const { trial, free, entry, eased, title } = session
  const record = { id: entry || trial || session.natural ? -1 : config.id }
  if (entry?.day) {
    record.character = entry.character
    record.day = entry.day
    if (entry.path) record.path = entry.path
  } else if (entry) record.practice = entry.id
  if (trial) record.character = trial.id
  if (free) record.free = true
  if (title) record.name = title
  record.source =
    trial || entry?.day || entry?.weekly || session.origin === 'practice' ? 'My Path' : entry ? 'Explore' : 'Studio'
  if (!entry && !trial && !free && !session.own) {
    record.rhythm = PranatmaFactory.timing(playable(config).pattern) + (eased ? ' · stepped down' : '')
    record.recipe = { id: config.id, pattern: [...config.pattern], mode: config.mode, target: config.target }
  } else if (free || session.own) record.rhythm = 'Own pace'
  else if (entry) record.rhythm = plan.rhythm + (eased ? ' · stepped down' : '')
  else record.rhythm = trial.counts.join('s in · ') + 's out'
  return record
}
const marksNow = () => session.free || session.own || plan.mode === 'natural' ? { breaths: [], cycles: [] } : keep.marks(plan.phases, session.late)
// Whole breaths and whole cycles up to a moment in the plan.
function counted(until) {
  const { breaths, cycles } = marksNow()
  const done = { breaths: keep.reached(breaths, until), cycles: keep.reached(cycles, until) }
  return { ...(done.breaths && { breaths: done.breaths }), ...(done.cycles && { cycles: done.cycles }) }
}
// One practice has one record, however many times its end is reported.
function addRecord(record) {
  const at = historyLog.findIndex((r) => r.key === record.key)
  if (at < 0) historyLog.unshift(record)
  else historyLog[at] = { ...historyLog[at], ...record }
  historySaved = saveHistory()
}
// The open practice is written down as it goes, so closing the app at any moment loses nothing.
// Three first breaths are only a try, so they are left out.
const jot = (key, text) => {
  try {
    text ? localStorage.setItem(key, text) : localStorage.removeItem(key)
  } catch { /* The practice goes on without it. */ }
}
function jotSession() {
  // A record that could not be saved stays in the note, for the next launch.
  if (!session && (!jotted || !historySaved)) return
  jotted = !!session && !session.trial
  const text = jotted ? JSON.stringify({
    key: session.receipt, start: session.began, late: session.late, total: session.free ? 0 : plan.duration,
    lesson: !!session.entry?.day && !session.entry.replay, planned: !!session.entry?.programme, at: session.timer.elapsed / 1000, when: Date.now(), ...marksNow(), record: sketch(),
  }) : ''
  jot('open', text)
  jot('openAt', '')
  window.Android?.keepSession?.(text)
}
// Out of sight the phone keeps the count instead.
function checkpoint() {
  if (session && jotted && !away && !session.timer.paused) jot('openAt', Math.round(session.timer.sample(performance.now())) + ' ' + Date.now())
}
setInterval(checkpoint, 5000)
// `early` says how a practice ended before its close: 'stopped' or 'interrupted'. It never counts as the day's lesson.
function finish(leaving = false, early = false) {
  if (!session) return
  const quiet = leaving || early || session.free || session.own || plan.silent || document.hidden || away
  const { trial, free, entry, receipt, title, late } = session
  const done = plan
  const record = {
    ...sketch(),
    time: Date.now(),
    length: free ? Math.max(0.001, session.timer.sample(performance.now()) / 1000) : (session.length ?? plan.duration - late),
    key: receipt,
    ended: early || 'completed',
  }
  const prior = pathChoice.lessons.length, sparked = !!pathChoice.spark
  storePath(
    PranatmaFactory.recordDay(pathChoice, {
      id: receipt,
      day: PranatmaFactory.localDay(),
      source: trial ? 'trial' : entry?.day && !entry.replay && !early ? 'lesson' : 'general',
      // Skipping the last seconds of rest still completes the practice.
      seconds: free || late || early ? record.length : plan.duration,
    }),
  )
  // Breaths are the counted in-breaths. At someone's own pace nobody counted, so nothing is claimed.
  Object.assign(record, counted(session.length === undefined ? Infinity : late + session.length))
  showColours()
  addRecord(record)
  writeCopy() // A finished practice does not wait for the next change.
  if (!quiet) {
    feel('complete')
    feeling = false
  }
  end()
  if (early) return
  if (trial) return journey.completed(!sparked && !!pathChoice.spark)
  if (entry) return trail.finish(entry, prior, record.length)
  if (free) {
    $('details').innerHTML =
      trail.thanks() + '<button class="primary wide" id="done">Keep this pace</button>'
    $('done').onclick = () => sheet.close()
    feedback($('details'))
    trail.offerShare($('details'))
    modal('details', 'Practice complete')
    return
  }
  $('details').innerHTML =
    trail.thanks() + '<p id="doneLine"></p><button id="done" class="primary wide">Keep this pace</button>'
  content('doneLine', (title || technique().name) + ' · ' +
    done.cycles +
    (done.cycles === 1 ? ' cycle · ' : ' cycles · ') +
    clock(done.duration))
  $('done').onclick = () => sheet.close()
  feedback($('details'))
  trail.offerShare($('details'))
  modal('details', 'Practice complete')
}
// Most of a lesson is the lesson. One whole cycle is worth a line in History, and a minute makes a practice day.
const { ENOUGH } = keep
function spent() {
  const seconds = session.timer.sample(performance.now()) / 1000 - session.late
  return Math.max(0, session.free ? seconds : Math.min(seconds, plan.duration - session.late))
}
const enough = () => (!!session.entry?.day && !session.entry.replay || !!session.entry?.programme) && spent() >= plan.duration * ENOUGH
const worth = () => keep.worthKeeping(spent(), counted(session.late + spent()).cycles || 0)
function stopPractice(how = 'stopped') {
  if (!session) return
  const { trial, entry } = session
  const seconds = trial ? 0 : spent()
  if (!trial && !session.free) session.length = seconds
  if (enough()) return finish()
  const kept = !trial && worth() ? seconds : 0
  if (kept) finish(false, how)
  else end()
  if (entry) {
    changeTab(entry.day || entry.weekly ? 'practice' : 'explore')
    trail.settle(!!entry.day, kept)
  } else if (kept) announce('Saved · ' + clock(Math.floor(kept)) + '. Come back whenever you like.')
  if (trial) journey.returnToCard()
}
$('completeFree').onclick = () => {
  if (session?.free && !session.timer.paused) finish()
}
// `late` is how far a shared practice had already gone when this phone joined.
function start(trial = null, free = !pathChoice.paced, entry = null, late = 0) {
  if (session) return
  hush()
  const origin = tab
  changeTab('sanctuary')
  if (trial) {
    const [a, b] = trial.counts
    plan = buildPlan({ id: -1, pattern: [a, 0, b, 0], target: 3, mode: 'cycles' })
  }

  const now = performance.now()
  session = {
    timer: new PranatmaFactory.SessionClock(now - late * 1000),
    late,
    entry,
    origin,
    began: Date.now(),
    receipt: Date.now().toString(36) + '-' + Math.random().toString(36).slice(2),
    index: -1,
    trial,
    free,
    natural: free && pathChoice.paced,
  }
  if (late) session.timer.sample(now)
  updateControls()
  showSound()
  tick(now)
  if (wantsSound() && !sounding() && !plan.silent)
    announce(phoneQuiet() === 'zero' ? 'Media volume is off. Turn it up to hear the guide.' : 'Your phone is on silent. Tap the speaker to play anyway.', 7000)
}
function pause() {
  if (!session || session.timer.paused) return
  hush()
  still()
  session.timer.pause(performance.now())
  if (!session.free && session.timer.elapsed / 1000 >= plan.duration) return finish(true)
  // A turn that happened before pause must not be replayed on resume.
  session.index = position(plan, session.timer.elapsed / 1000)
  cancelAnimationFrame(frameId)
  silence()
  air.stop()
  $('dim').hidden = true
  matchBars()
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
  if (!session && ((pathChoice.paced && (holds(config.pattern) || config.id >= 5)) || config.id === 1 || (technique().sides && !pathChoice.paced) || (config.id === 2 && !pathChoice.quiet))) {
    $('details').innerHTML =
      '<p>' +
      technique().guide +
      '</p><button class="primary wide begin" id="readyTechnique">Begin ' +
      (pathChoice.paced ? 'with counts' : 'at my pace') +
      '</button><details class="precautions"><summary>Practice precautions ⓘ</summary><p>' + caution + '</p></details>'
    modal('details', technique().name)
    $('readyTechnique').onclick = () => {
      sheet.close()
      start()
    }
  } else if (!session) start()
  else if (session.timer.paused) resume()
  else pause()
}
$('toggle').onclick = toggle
$('adjust').onclick = () => (session ? stopPractice() : changeTab('studio'))

// Sample an absolute timeline instead of incrementing a timer on each frame.
function tick(now) {
  if (!session || session.timer.paused) return
  if (session.free) {
    render()
    return
  }
  const previous = session.timer.elapsed
  const elapsed = session.timer.sample(now) / 1000
  const delta = session.timer.elapsed - previous
  if (settings.view === 'bloom' && !reduced() && slowFrames < 16) {
    // Let occasional dropped frames decay. Only sustained lag costs detail.
    slowFrames = delta > 23 && delta < 120 ? slowFrames + 1 : Math.max(0, slowFrames - 0.5)
    if (slowFrames >= 16 && !compact) {
      compact = true
      resizeGuide()
    }
  }
  if (elapsed >= plan.duration) {
    // Out of sight the phone keeps the time, and it may have ended the practice earlier.
    if (away && session.carried) return void (frameId = requestAnimationFrame(tick))
    return finish()
  }
  const index = position(plan, elapsed)
  const current = plan.phases[index]
  const turning = index !== session.index
  if (turning) session.index = index
  air.follow(elapsed)
  if (turning && !away) {
    const step = plan.phases[index]
    bed.breathe(session.own || plan.mode === 'natural' ? 4 : step.kind, step.end - elapsed)
    if (step.kind === 4 || session.own) {
      silence()
      if (step.cue === 'Rest' && !session.own && !plan.silent) feel('turn')
      const edge = step.cue === 'Settle' || index === plan.phases.length - 1
      if (settings.bell && edge && session.entry && !session.own && !plan.silent && elapsed - step.start < .25) shimmer('bell', index > 0)
      else if (settings.eyes && !session.own && !plan.silent && step.cycle && elapsed - step.start < .25) shimmer('turn')
    }
    else cue(step, step.end - elapsed)
    if (index === 0 && elapsed < .25) greet()
    if (!session.own && !plan.silent && elapsed - step.start < .25 && !(settings.bell && index === plan.phases.length - 1)) say(spokenLine(step, index))
  }
  if (settings.eyes && !away && !session.own && !plan.silent && current.kind < 4) {
    const fraction = (elapsed - current.start) / (current.end - current.start)
    const beat = Math.floor(fraction * 3)
    if (turning && current.kind === 0 && current.cycle > 1 && elapsed - current.start < .25) shimmer('turn')
    if (!turning && settings.haptic && beat && beat !== session.beat && delta < 180 &&
        (current.kind === 0 || current.kind === 2)) {
      const rise = current.kind === 0 ? beat : 3 - beat
      feel('step', rise === 1 ? 'soft' : settings.strength)
    }
    session.beat = beat
  }
  render()
  frameId = requestAnimationFrame(tick)
}
const guideNow = () => ({ voice: settings.voice, tradition: settings.tradition })
// Every line ends inside its own phase, so words never run into the next cue or a hold.
const spokenLine = (step, index) => sounds.fitting(sounds.line(step, guideNow(), session.entry && index === plan.phases.length - 1 ? plan.duration : 0, session.own ? 0 : step.rounds ?? plan.cycles, historyLog.length), step.end - step.start)
// One short thought before the first breath. It is read on screen until a voice has been recorded.
const firstThought = () => {
  const { entry } = session
  if (!entry || plan.silent || pathChoice.quiet) return null
  return entry.day && sounds.daily(entry.path || entry.character, entry.day, entry.prompt, guideNow())
    || sounds.thought(guideNow(), Math.floor(Date.now() / 86400000) + entry.id.length)
}
// The bowl speaks first. A thought that would reach into the first breath is read instead of heard.
const GREETING = 0.5
function greeting(words) {
  const first = session.own || plan.mode === 'natural' ? null : plan.phases.find((step) => step.kind !== 4)
  return sounds.clips.includes(words?.clip) && (!first || GREETING + sounds.ends(words.clip) <= first.start)
}
function greet() {
  const words = firstThought()
  if (!words) return
  const mine = session, aloud = greeting(words)
  if (aloud) setTimeout(() => { if (session === mine && !mine.timer.paused && !away) say(words.clip) }, GREETING * 1000)
  if (words.shown || !aloud) session.words = words.text
}
function spoken(step) {
  let label = (settings.sanskrit ? sanskrit : phaseNames)[step.kind] || step.cue
  if (step.hum && !pathChoice.quiet) label = settings.sanskrit ? label + ' · Hum' : 'Hum out'
  if (step.nostril) label += ' ' + step.nostril
  return step.sound ? 'Chant ' + step.sound : label
}
// The phone keeps a session going while the app is out of sight or the screen is off. It receives
// every remaining cue once, and shows Pause, Resume and End beside the clock.
let away = false,
  syncing = false
function script() {
  const lines = []
  const at = (seconds, kind, value) => lines.push([Math.round(seconds * 1000), kind, value])
  const part = (...numbers) => numbers.map((n) => Number(n.toFixed(4))).join()
  const free = session.free || session.own || plan.mode === 'natural'
  const level = settings.strength === 'normal' ? '' : '-' + settings.strength
  const who = session.trial?.id || pathChoice.character
  const loud = !settings.muted && settings.volume > 0 && !pathChoice.quiet
  const loops = loud && !plan.silent && settings.depth ? bed.recipes() : []
  const depth = sounds.depthOf(bed.chosen())
  if (loops.length) {
    at(0, 'd', [Number((settings.depth / 100).toFixed(2)), ...loops].join('/'))
    at(0, 'b', sounds.opening(4, depth).toFixed(3) + ',1')
  }
  const breathing = loud && settings.breathSound && !free && !plan.silent
  if (breathing) at(0, 'w', sounds.airs())
  if (session.free || session.own) return [...lines, [0, 's', 'Breathe']].map((line) => line.join('|')).join('\n')
  const words = firstThought()
  const breathe = (step) => loops.length && !free && at(step.start, 'b', sounds.opening(step.kind, depth).toFixed(3) + ',' + Math.min(60, step.end - step.start).toFixed(2))
  const speak = (seconds, file) => loud && file && sounds.clips.includes(file) && at(seconds, 'v', file + ',1')
  const buzz = (seconds, name, strength = level) => settings.haptic && at(seconds, 'f', name + strength)
  const chime = (seconds, name, closing) => {
    const { files, tones } = threshold(closing)
    if (name === 'bell' && speak(seconds, recording(files))) return
    if (loud) at(seconds, 't', (name === 'bell' ? tones : CHIMES[name]).map(([hz, delay, attack, length, volume]) => part(hz, delay, attack, length, volume, 0)).join(';'))
  }
  if (greeting(words)) speak(GREETING, words.clip)
  for (const [i, step] of plan.phases.entries()) {
    const resting = step.kind === 4
    at(step.start, 's', free && !resting ? 'Breathe' : spoken(step))
    if (plan.silent) continue
    const seconds = step.end - step.start
    breathe(step)
    const opens = settings.bell && session.entry && (step.cue === 'Settle' || i === plan.phases.length - 1)
    if (!opens || step.cue === 'Settle') speak(step.start, spokenLine(step, i))
    if (resting) {
      if (step.cue === 'Rest') buzz(step.start, 'turn')
      if (opens) chime(step.start, 'bell', step.cue !== 'Settle')
      else if (settings.eyes && step.cycle) chime(step.start, 'turn')
      continue
    }
    if (breathing && sounds.airOf(step)) {
      const spokenOver = spokenLine(step, i)
      at(step.start, 'a', part(step.kind, seconds, lean(step), spokenOver ? sounds.ends(spokenOver) : 0))
    }
    buzz(step.start, ['inhale' + (who ? ':' + who : ''), 'hold', 'exhale' + (who ? ':' + who : ''), 'pause'][step.kind])
    if (loud && !held(step) && seconds >= 0.1 && settings.sound !== 'Silent') {
      const d = ring(step, seconds)
      const { freq, ocean, attack, parts } = tone(step, d)
      at(step.start, ocean ? 'n' : 't', parts.map(([multiple, volume, side]) => part(freq * multiple, 0, attack, d, volume, side)).join(';'))
    }
    if (!settings.eyes) continue
    if (step.kind === 0 && step.cycle > 1) chime(step.start, 'turn')
    if (step.kind === 0 || step.kind === 2)
      for (const beat of [1, 2]) buzz(step.start + (seconds * beat) / 3, 'step', (step.kind === 0 ? beat : 3 - beat) === 1 ? '-soft' : level)
  }
  if (!plan.silent) buzz(plan.duration, 'complete')
  return lines.sort((a, b) => a[0] - b[0]).map((line) => line.join('|')).join('\n')
}
function tellSession() {
  if (!window.Android?.carry || syncing) return
  if (!session) return void window.Android.carry('', '', 0, 0, 0, false, false)
  const name = (session.entry?.title || session.title || session.trial?.practice || (session.free ? 'Natural breath' : technique().name)).slice(0, 80)
  session.carried = window.Android.carry(name, script(), Math.round(session.timer.elapsed),
    session.free ? 0 : Math.round(plan.duration * 1000), settings.muted ? 0 : Math.round(settings.volume), !session.timer.paused, settings.aloud) === true
}
// Catch up with whatever happened outside: time passed, a pause from the lock screen, or the end.
window.syncSession = (shown) => {
  if (shown === true) away = false
  if (!session?.carried) return
  const [state, time, why] = window.Android.carried().split(' ')
  const now = performance.now()
  syncing = true
  try {
    if (state === 'none') {
      // Ended from outside. Only the time the phone counted is real.
      session.timer = new PranatmaFactory.SessionClock(now - (Number(time) || 0))
      session.timer.pause(now)
      return stopPractice(why === 'lapsed' ? 'interrupted' : 'stopped')
    }
    if (state === 'done') return finish()
    const drift = session.timer.sample(now) - Number(time)
    const paused = state === 'paused'
    if (Math.abs(drift) > 250 || paused !== session.timer.paused) {
      session.timer = new PranatmaFactory.SessionClock(now - Number(time))
      if (paused) session.timer.pause(now)
      else session.timer.sample(now)
    }
    session.index = position(plan, session.timer.elapsed / 1000)
    cancelAnimationFrame(frameId)
    if (paused) {
      hush()
      still()
      silence()
      air.stop()
    }
    updateControls()
    render()
    if (!paused) tick(now)
  } finally {
    syncing = false
  }
}
function render() {
  if (tab !== 'sanctuary') return
  const free = session?.entry
    ? session.own || plan.mode === 'natural'
    : (session?.free ?? !pathChoice.paced)
  const trial = session?.trial
  const quietHum = pathChoice.quiet && config.id === 2
  content(
    'name',
    session?.entry?.title ||
      session?.title ||
      trial?.practice ||
      (free && (config.id <= 0 || session?.natural)
        ? 'Natural breath'
        : quietHum
          ? 'Quiet exhale'
          : technique().name),
  )
  content(
    'description',
    !session
      ? 'Breathe at your own rhythm'
      : session?.entry
        ? free
          ? 'Your own pace'
          : session.eased
            ? PranatmaFactory.timing(plan.pattern)
            : plan.rhythm
        : free
          ? 'Follow your own pace'
          : trial
            ? 'Three easy breaths'
            : quietHum
              ? 'No humming'
              : session.eased
                ? PranatmaFactory.timing(plan.pattern)
                : technique().label,
  )
  const time = session && !session.free ? session.timer.elapsed / 1000 : 0
  const step = plan.phases[position(plan, time)]
  const resting = step.kind === 4 || session?.own
  const settling = session && !session.own && step.cue === 'Settle'
  $('orb').classList.toggle('idle', !session || !!session.timer.paused || !!resting || free)
  $('number').classList.toggle('settling', !!settling && !session.timer.paused)
  const fraction = (reduced() ? Math.floor(time) : time) / plan.duration
  let label = 'Ready'
  if (session) {
    label = spoken(step)
    if (free) label = 'Breathe'
    if (resting) label = session.own ? 'Breathe' : step.cue
    if (session.timer.paused) label = 'Paused'
  }
  content('number', session && ((!free && !resting) || settling) ? String(Math.ceil(step.end - time)) : '')
  content('phase', label)
  $('phase').classList.toggle('long', label.length > 9)
  if (tab === 'sanctuary' && session) updateChips()
  if (session?.entry && !session.own && step === plan.phases[plan.phases.length - 1]) {
    session.summary = ''
    content('summary', plan.duration >= 300
      ? 'Cup your warm palms over your closed eyes.'
      : 'Come back slowly. Breathe as you like.')
  } else if (session?.words && step.cue === 'Settle') {
    session.summary = ''
    content('summary', session.words)
  } else if (session?.entry) {
    const key = step.cycle + '-' + Math.ceil(plan.duration - time) + '-' + resting + '-' + (step.next || '')
    if (session.summary !== key) {
      session.summary = key
      summary([
        ['wind', resting ? step.next ? 'Next · ' + step.next : 'Breathe naturally' : 'Round ' + step.cycle + ' of ' + (step.rounds ?? plan.cycles)],
        ['clock', clock(plan.duration - time) + ' left'],
      ])
    }
  } else if (free) {
    if (session) {
      content('summary', trial ? 'Three easy breaths, just as they come.' : 'Let your breath come naturally.')
    } else {
      $('summary').innerHTML = '<button id="setPace">Own pace · Change in Settings</button>'
      $('setPace').onclick = () => $('settings').click()
    }
  } else if (!session) {
    const rhythm = plan.pattern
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
  if (simpleGuide || !guideReady || $('discovery').open) return
  try {
    paintGuide(free, time, resting, step, fraction)
  } catch {
    simplify()
  }
}
function paintGuide(free, time, resting, step, fraction) {
  if (settings.view === 'wave' && !free && !session?.own) paintTrace($('trace'), plan, time, settings.light, reduced(), settings.sanskrit ? sanskrit : ['In', 'Hold', 'Out', 'Pause'])
  else {
    if (settings.view === 'bloom') {
      const moving = session && !free && (!resting || step.from) && !session.own && !reduced()
      paintBloom(moving ? fullness(step, time) : 0, !!moving && step.kind === 2)
    } else {
      if (!orb) {
        orb = new PranatmaFactory.Orb($('silk'))
        orb.resize(guideSize || $('visual').clientHeight, compact)
      }
      // Begin at the ready pose. A fresh session must never shrink on inhale.
      let level = 0.68
      if (step.from !== undefined && !session?.own && !reduced()) level = fullness(step, time)
      else if (session?.entry && resting && !reduced() && !free) {
        const x = step.cue === 'Settle' ? Math.min(1, time / step.end) : 1
        level = .68 * (1 - x * x * (3 - 2 * x))
      }
      if (session && !free && !resting && !reduced()) {
        const breath = fullness(step, time)
        level = step.start === 0 && !session.entry ? 0.68 + 0.32 * breath : breath
      }
      const moving = session && !free && !resting && !reduced()
      const since = time - step.start
      orb.draw(level, !!moving && step.kind === 2, settings.light, session?.trial?.id || pathChoice.character,
        moving && step.kind % 2 ? since / (step.end - step.start) : -1,
        moving && since < 0.7 ? since / 0.7 : -1)
    }
    $('progress').setAttribute('stroke-dashoffset', 1 - fraction)
    $('marker').setAttribute('transform', 'rotate(' + 360 * fraction + ' 200 200)')
  }
}
function resizeGuide() {
  guideSize = $('visual').clientHeight
  if (!simpleGuide && guideSize) {
    try {
      bloom?.resize(guideSize, compact)
      orb?.resize(guideSize, compact)
    } catch { simplify() }
  }
  if (plan) render()
}
window.addEventListener('resize', resizeGuide)
// With very large letters the name steps aside, so the portrait, sound and settings all fit.
function fitName() {
  $('identity').classList.remove('slim')
  $('identity').classList.toggle('slim', $('identity').scrollWidth > $('identity').clientWidth + 1)
}
window.addEventListener('resize', fitName)
document.fonts?.ready.then(fitName)
if (window.ResizeObserver) new ResizeObserver(resizeGuide).observe($('visual'))
function background(left) {
  if (left === true) away = true
  bed.sync()
  air.stop()
  journey.interrupt()
  cancelAnimationFrame(idleFrame)
  cancelGesture()
  // The phone carries a running session on. Without that service, leaving still pauses it.
  if (session?.carried && !session.timer.paused) return
  hush()
  pause()
  silence()
}
PranatmaFactory.bindLifecycle(window, background, () => {
  if (daily.open) daily.dispatchEvent(new Event('cancel', { cancelable: true }))
  else if (sheet.open) sheet.close()
  else if ($('discovery').open) journey.back()
  else if (!$('dim').hidden) $('dim').click()
  else if (tab === 'guidePage') changeTab('explore')
  else if (tab === 'studio') changeTab(editorOrigin)
  else if (tab === 'practice' && $('today').hidden) selectPage($('showToday'))
  else if (tab === 'explore' && $('techniques').hidden) selectPage($('showTechniques'))
  else if (session && tab !== 'sanctuary') changeTab('sanctuary')
  else if (tab === 'explore') changeTab('practice')
  else if (tab === 'sanctuary' && !session) changeTab('practice')
  else if (session) {
    if (!session.timer.paused) pause()
    else {
      $('details').innerHTML =
        '<p>This practice is paused. ' + (session.trial || !worth() && !enough() ? 'A few seconds aren’t added to your history.' : enough() ? 'You’ve done enough to complete today.' : 'Ending now keeps the minutes you’ve done.') + '</p><button class="primary wide" id="keepPaused">Stay paused</button><button class="chip wide" id="endPaused">End practice</button>'
      modal('details', 'End this practice?')
      $('keepPaused').onclick = () => sheet.close()
      $('endPaused').onclick = () => {
        sheet.close()
        stopPractice()
      }
      $('keepPaused').focus()
    }
  } else return false
  return true
})
document.addEventListener('keydown', (event) => {
  if (sheet.open || $('discovery').open || event.repeat) return
  if (event.key === 'Escape') window.handleBack()
  if (event.code === 'Space' && tab === 'sanctuary' && event.target === document.body) {
    event.preventDefault()
    toggle()
  }
})

// One pointer, one action. Vertical list scrolling and pinch zoom stay native.
let press,
  blockClick = false
function cancelGesture() {
  if (press?.kind === 'sheet') sheet.style.removeProperty('translate')
  press = null
}
function adjacent(container, delta, selector = '[data-page]') {
  const items = Array.from(container.querySelectorAll(selector)).filter((b) => !b.hidden)
  const index = items.findIndex((b) => b.matches('[aria-pressed=true],[aria-current=page]'))
  if (index !== -1) items[index + delta]?.click()
}
function swipePage(dir) {
  if ($('discovery').open) {
    if (dir < 0 && $('backStep')) journey.back()
  } else if (sheet.open) {
    if (!$('preferences').hidden) adjacent($('settingsPages'), dir)
  } else if (tab === 'practice') adjacent($('pathPages'), dir)
  else if (tab === 'explore') adjacent($('libraryPages'), dir)
  else if (tab === 'guidePage' || tab === 'studio') {
    if (dir < 0) window.handleBack()
  } else if (!session) adjacent(document.querySelector('nav'), dir, 'button')
}
document.addEventListener(
  'pointerdown',
  (e) => {
    cancelGesture()
    blockClick = false
    if (!e.isPrimary || e.button !== 0 || e.target.closest('input,select,textarea,label,.strip,.dial,#ember,#dim'))
      return
    const target = e.target
    let kind
    if (target.closest('#visual') && session) kind = 'guide'
    else if (e.pointerType !== 'mouse' && target.closest('nav') && !session) kind = 'tabs'
    else if (sheet.open && target.closest('#sheet > .row') && !target.closest('button')) kind = 'sheet'
    else if (
      e.pointerType !== 'mouse' &&
      target.closest('#practice,#explore,#guidePage,#sanctuary,#discovery,#preferences')
    )
      kind = 'page'
    if (!kind) return
    if (kind === 'sheet' || kind === 'guide') target.setPointerCapture(e.pointerId)
    press = {
      kind,
      id: e.pointerId,
      x: e.clientX,
      y: e.clientY,
      time: e.timeStamp,
      session,
      tab,
      axis: null,
    }
  },
  true,
)
document.addEventListener('pointermove', (e) => {
  if (!press || press.id !== e.pointerId) return
  const dx = e.clientX - press.x,
    dy = e.clientY - press.y
  if (!press.axis) {
    if (Math.hypot(dx, dy) < 12) return
    press.axis =
      Math.abs(dx) > Math.abs(dy) * 1.35 ? 'x' : Math.abs(dy) > Math.abs(dx) * 1.35 ? 'y' : 'diagonal'
  }
  if (press.kind === 'sheet' && press.axis === 'y' && !reduced())
    sheet.style.translate = '0 ' + Math.max(0, dy) + 'px'
})
document.addEventListener('pointercancel', cancelGesture)
document.addEventListener(
  'click',
  (e) => {
    if (blockClick && e.detail) {
      e.preventDefault()
      e.stopImmediatePropagation()
      blockClick = false
    }
  },
  true,
)
document.addEventListener('pointerup', (e) => {
  const start = press
  if (!start || start.id !== e.pointerId) return
  const dx = e.clientX - start.x,
    dy = e.clientY - start.y
  const duration = e.timeStamp - start.time
  cancelGesture()
  if (start.session !== session || tab !== start.tab) return
  if (!start.axis && Math.hypot(dx, dy) < 12) {
    if (start.kind === 'guide' && duration < 550) toggle()
    return
  }
  blockClick = true
  if (start.kind === 'sheet') {
    if (start.axis === 'y' && dy >= 72) sheet.close()
    return
  }
  if (
    start.kind === 'guide' &&
    start.axis === 'y' &&
    Math.abs(dy) >= 20 &&
    !pathChoice.quiet &&
    !plan.silent
  ) {
    settings.volume = Math.round(Math.max(0, Math.min(100, settings.volume - dy / 2)))
    settings.muted = settings.volume === 0
    air.volume(settings.volume / 100)
    if (master) master.gain.setTargetAtTime(settings.volume / 100, context.currentTime, 0.03)
    refreshSettings()
    announce('Volume ' + settings.volume + '%')
    return
  }
  if (start.axis !== 'x' || Math.abs(dx) < 54 || Math.abs(dx) < Math.abs(dy) * 1.35) return
  const dir = dx < 0 ? 1 : -1
  if (start.kind === 'guide') {
    if (!$('views').hidden) adjacent($('views'), dir, '[data-view]')
  } else if (start.kind === 'tabs') adjacent(document.querySelector('nav'), dir, 'button')
  else swipePage(dir)
})
sheet.addEventListener('close', cancelGesture)
$('dim').onclick = () => {
  $('dim').hidden = true
  matchBars()
}

// Only the packaged app has the launcher and local reminder bridge.
const daily = document.createElement('dialog')
daily.id = 'dailySetup'
daily.setAttribute('aria-labelledby', 'dailyTitle')
document.body.append(daily)
// What Google Play says about Plus. The phone remembers the answer for days without a signal.
const shop = {
  owned: false,
  // 'year', 'life', or 'both' while a yearly plan still renews beside a lifetime one.
  plan: '',
  price: '',
  yearPrice: '',
  note: '',
  act(action) {
    this.note = window.Android?.shop ? action === 'manage' ? '' : 'wait' : 'none'
    // The answer comes back through shopNews, so a finished purchase is always welcomed.
    window.Android?.shop?.(action)
    this.draw()
  },
  look() {
    if (!this.price && !this.yearPrice || !this.owned) this.act('look')
  },
  draw() {
    if (!$('buyLife')) return
    const notes = { wait: 'Asking Google Play…', none: 'You can buy this in the Android app from Google Play.', offline: 'Google Play can’t be reached right now. Try again in a while.', pending: 'Your payment is on its way. Plus opens as soon as Google Play confirms it.', empty: 'No purchase found for this Google account.', soon: 'This isn’t on sale in your country yet.', preview: 'This is the test build. Nothing is charged, and Restore closes Plus again.', manage: 'Open Google Play, then Payments & subscriptions, to change your plan.', ended: 'Your yearly plan has ended. Everything you did is still here.' }
    const life = this.plan === 'life' || this.plan === 'both', year = this.plan === 'year'
    content('buyYear', year ? 'Your yearly plan is active' : this.yearPrice ? 'Yearly · ' + this.yearPrice + ' a year' : 'Yearly')
    $('buyYear').hidden = life
    $('buyYear').disabled = this.owned || !this.yearPrice
    content('buyLife', life ? 'Plus is yours, for life' : this.price ? 'For life · ' + this.price + ' once' : 'For life')
    $('buyLife').disabled = life || !this.price
    $('manageYear').hidden = !year && this.plan !== 'both'
    content('shopTerms', this.plan === 'both' ? 'Your yearly plan still renews. Cancel it in Google Play, because buying for life does not stop it.'
      : life ? 'Nothing renews. Thank you.'
      : year ? 'It renews each year until you cancel in Google Play. If you buy for life, cancel the yearly plan there too.'
      : 'Yearly renews each year at the price shown until you cancel in Google Play, anytime. For life is one payment and never renews.')
    content('shopNote', notes[this.note] || '')
  },
}
try {
  shop.owned = window.Android?.shop?.('owned') === true
  // Until there was a yearly plan, owning always meant for life.
  const plan = shop.owned && window.Android.shopPlan?.()
  shop.plan = shop.owned ? ['year', 'both'].includes(plan) ? plan : 'life' : ''
} catch { /* What is free never depends on this. */ }
window.shopNews = (owned, price, note, plan, yearPrice) => {
  const before = shop.owned
  shop.owned = owned === true
  shop.plan = shop.owned ? ['year', 'both'].includes(plan) ? plan : 'life' : ''
  if (typeof price === 'string' && price.length <= 40) shop.price = price
  if (typeof yearPrice === 'string' && yearPrice.length <= 40) shop.yearPrice = yearPrice
  shop.note = typeof note === 'string' ? note : ''
  shop.draw()
  if (shop.owned === before || session) return
  if (tab === 'practice') trail.home()
  if (!shop.owned) {
    if (note === 'ended' && !(sheet.open && $('buyLife'))) announce('Your yearly plan has ended. Everything you did is still here.', 6000)
    return
  }
  if (!$('buyLife')) return
  shimmer('award')
  sheet.close()
  announce(shop.plan === 'year' ? 'Plus is open. Thank you.' : 'Plus is yours, for life. Thank you.')
}
// Steps aside without an answer. Today offers reminders again later.
function leaveDaily() {
  daily.close()
  daily.textContent = ''
  window.refreshWidget = null
}
function setupDaily(finish, moment = -1) {
  if (daily.open) return
  const device = window.Android
  const state = device.routine()
  const pinned = () => (device.routine() & 16) !== 0
  const title = (text) => '<h1 id="dailyTitle">' + text + '</h1>'
  function close() {
    leaveDaily()
    if (finish) {
      save('introduced', true)
      finish()
    }
  }
  const hour = new Date().getHours()
  const current = moment >= 0 ? moment : hour < 5 || hour >= 18 ? 2 : hour < 12 ? 0 : 1
  const scenes = ['morning', 'midday', 'evening']
  const cues = ['My Path', 'One quiet minute', 'Lights Low']
  const captions = ['Begin softly, before the day gets loud.', 'Leave one slow breath between two tasks.', 'Give the day four minutes to fade.']
  const guide = PranatmaFactory.characters.find((c) => c.id === pathChoice.character)
  const format = n => String(n).padStart(2, '0')
  function schedule() {
    window.refreshWidget = null
    const times = ['Morning', 'Midday', 'Evening']
    const range = ['00:00', '12:00', '18:00']
    daily.innerHTML = title('When would a pause help?') +
      '<div class="noticeSample"><img alt="" id="noticeArt"><p id="noticeCue"></p></div>' +
      times.map((time, i) => {
        const minutes = device.reminderMinute?.(i) ?? [480,780,1200][i]
        const clock = format(Math.floor(minutes / 60)) + ':' + format(minutes % 60)
        const max = ['11:59', '17:59', '23:59'][i]
        return `<div class="slot"><label><input id="return${i}" type="checkbox" ${state & (1 << i) || moment === i ? 'checked' : ''}><span>${time}<small>${cues[i]}</small></span></label>
          <input id="time${i}" aria-label="${time} reminder time" type="time" required min="${range[i]}" max="${max}" value="${clock}"></div>`
      }).join('') +
      '<p id="deliveryInfo" role="status">' + (state & 32 ? 'Allow notifications in Android Settings for reminders.' : 'One soft bowl, on this device only. Delivery times are approximate.') + '</p>' +
      '<button class="primary wide" id="saveReturns">Save my choices</button><button class="wide" id="noReturns">No reminders</button>'
    const preview = i => {
      $('noticeArt').src = scenes[i] + '.webp'
      content('noticeCue', captions[i])
    }
    preview(current)
    for (let i = 0; i < 3; i++) {
      $('return' + i).onchange = () => preview(i)
      const input = $('time' + i)
      input.onfocus = () => preview(i)
      input.onchange = () => {
        $('return' + i).checked = true
        preview(i)
      }
    }
    $('saveReturns').onclick = () => {
      let mask = 0
      const minutes = []
      for (let i = 0; i < 3; i++) {
        const input = $('time' + i)
        if ($('return' + i).checked) mask |= 1 << i
        if (!input.validity.valid && $('return' + i).checked) {
          content('deliveryInfo', 'Choose a time from ' + input.min + ' to ' + input.max + ' for ' + times[i].toLowerCase() + '.')
          input.focus()
          return
        }
        minutes.push(input.validity.valid ? input.valueAsNumber / 60000 : [480,780,1200][i])
      }
      if (mask) device.setTimes?.(...minutes)
      device.chooseRoutine(mask)
      tellReturn()
      close()
    }
    $('noReturns').onclick = () => {
      device.chooseRoutine(0)
      close()
    }
    daily.scrollTop = 0
    $('saveReturns').focus({ preventScroll: true })
  }
  daily.oncancel = (e) => {
    e.preventDefault()
    if (!finish) close()
  }
  daily.innerHTML = title('A breath within reach') +
    '<p>Your character and your day, on your home screen. Tap the character for one slow breath without opening the app.</p>' +
    `<div class="widgetSample" aria-label="Widget preview"><div><img src="${guide ? PranatmaFactory.art(guide.id, guide.color) : PranatmaFactory.art('ember', '#ffbf68')}" alt=""><span>Prāṇātma<strong>${guide ? 'Day ' + dayNow() + ' · ' + guide.name : cues[current]}</strong></span></div>
      <div><span>Equal</span><span>Long out</span><span>Box</span><span>Calm 1m</span></div></div>` +
    '<p id="pinHint" role="status"></p><button class="primary wide" id="pinBreath">Add Quick Breath</button><button class="wide" id="laterWidget">Continue without widget</button>'
  daily.showModal()
  window.refreshWidget = () => {
    const added = pinned()
    $('pinHint').textContent = added ? 'Quick Breath is on your home screen.' :
      state & 8 ? 'Confirm placement in Android.' : 'Long press your home screen, choose Widgets, then select Prāṇātma.'
    $('pinBreath').hidden = !added && !(state & 8)
    $('pinBreath').textContent = added ? 'Choose reminders' : 'Add Quick Breath'
    $('laterWidget').textContent = added || !(state & 8) ? 'Continue' : 'Continue without widget'
    $('laterWidget').hidden = added
    $('pinBreath').onclick = added ? schedule : () => device.chooseRoutine(-1)
  }
  $('laterWidget').onclick = schedule
  window.refreshWidget()
}
if (window.Android?.routine) {
  const manage = document.createElement('button')
  manage.className = 'wide chip'
  manage.textContent = 'Widget & daily reminders'
  manage.onclick = () => setupDaily(null)
  $('comfort').prepend(manage)
}

const endings = { completed: 'Completed', stopped: 'Ended early', interrupted: 'Interrupted' }
const feelings = ['Calmer', 'Energised', 'Same', 'Uncomfortable']
function feedback(container) {
  const record = historyLog[0]
  if (!record) return
  const box = document.createElement('div')
  box.className = 'feedback'
  box.innerHTML =
    '<p>How do you feel?</p><div class="tray two">' +
    feelings
      .map((v) => '<button aria-pressed="false" data-feel="' + v + '">' + v + '</button>')
      .join('') +
    '</div><p class="note" role="status"></p>'
  const status = () => {
    box.lastElementChild.textContent =
      (record.feeling === 'Uncomfortable'
        ? 'Stop and breathe normally. Seek medical help for severe or persistent symptoms. '
        : '') +
      (historySaved
        ? 'Saved in My Path → Journey'
        : 'Storage unavailable or full. This session is only in memory.')
  }
  box.onclick = (e) => {
    const choice = e.target.dataset.feel
    if (!feelings.includes(choice)) return
    record.feeling = record.feeling === choice ? undefined : choice
    for (const b of box.querySelectorAll('button'))
      b.setAttribute('aria-pressed', b.dataset.feel === record.feeling)
    historySaved = saveHistory()
    status()
    updateHistory()
  }
  const journal = document.createElement('details')
  journal.className = 'journal'
  journal.innerHTML = '<summary>Add a private reflection</summary><label>What did you notice?<textarea id="reflection" rows="3" maxlength="400" placeholder="A sensation, a thought, a small change…"></textarea></label><p class="note">🔒 Stored privately on this device</p><button class="chip wide" id="saveReflection">Save to history</button>'
  const input = journal.querySelector('textarea')
  input.oninput = () => {
    journal.querySelector('button').textContent = input.value.trim() ? 'Save to history' : 'Remove note'
  }
  journal.querySelector('button').onclick = () => {
    record.note = input.value.trim().slice(0, 400)
    historySaved = saveHistory()
    journal.querySelector('summary').textContent = record.note ? 'Edit reflection' : 'Add a private reflection'
    journal.open = !historySaved
    status()
    updateHistory()
  }
  container.prepend(box, journal)
  status()
}
// Saved records keep the first name of My Rhythm, 'Studio', so old history, copies and exports still match.
const placeName = (source) => (source === 'Studio' ? 'My Rhythm' : source)
function originOf(r) {
  return ['My Path', 'Explore', 'Studio'].includes(r.source)
    ? r.source
    : r.character
      ? 'My Path'
      : r.practice
        ? 'Explore'
        : 'Earlier'
}
function updateHistory() {
  trail.journeyPage()
  setFilter('All')
  drawHistory()
}
function setFilter(label) {
  for (const b of $('sourceFilter').querySelectorAll('button')) b.setAttribute('aria-pressed', b.dataset.source === label)
}
for (const b of $('sourceFilter').querySelectorAll('button')) b.onclick = () => {
  setFilter(b.dataset.source)
  drawHistory()
}
function drawHistory(limit = 12) {
  const filter = $('sourceFilter').querySelector('[aria-pressed=true]').dataset.source
  const list = historyLog.filter((r) => filter === 'All' || originOf(r) === filter)
  content(
    'total',
    list.length +
      ' session' +
      (list.length === 1 ? '' : 's') +
      ' · ' +
      clock(list.reduce((sum, r) => sum + r.length, 0)),
  )
  $('history').textContent = ''
  if (!list.length) $('history').innerHTML = '<p>Your quiet moments will gather here.</p>'
  for (const record of list.slice(0, limit)) {
    const reopen = trail.revisit(record)
    const row = document.createElement(reopen ? 'button' : 'div')
    row.className = 'row'
    const name =
      cleanName(record.name) ||
      trail.title(record) ||
      PranatmaFactory.characters.find((c) => c.id === record.character)?.practice ||
      (record.free === true && record.id <= 0
        ? 'Natural breath'
        : archivedNames[record.id] || (practices[record.id] || custom).name)
    const date = new Date(record.time).toLocaleString(undefined, {
      dateStyle: 'medium',
      timeStyle: 'short',
    })
    const label = document.createElement('span')
    label.textContent = name
    for (const line of [
      [placeName(originOf(record)), ['completed', 'stopped', 'interrupted'].includes(record.ended) ? endings[record.ended] : null, Number.isInteger(record.cycles) && record.cycles > 0 ? record.cycles + (record.cycles === 1 ? ' cycle' : ' cycles') : null, feelings.includes(record.feeling) ? record.feeling : null]
        .filter(Boolean)
        .join(' · '),
      typeof record.rhythm === 'string' ? record.rhythm.slice(0, 60) : '',
      date,
      typeof record.note === 'string' ? record.note.slice(0, 400) : '',
    ]) {
      if (!line) continue
      const small = document.createElement('small')
      small.textContent = line
      label.append(small)
    }
    const duration = document.createElement('span')
    duration.textContent = clock(record.length)
    if (reopen) {
      const action = document.createElement('small')
      action.textContent = 'Revisit'
      duration.append(action)
      row.onclick = reopen
    }
    row.append(label, duration)
    $('history').append(row)
  }
  $('older').hidden = limit >= list.length
  $('older').onclick = () => drawHistory(limit + 12)
}
$('exportHistory').onclick = () => trail.exportHistory()
$('keepSafe').onclick = () => trail.keepSafe()
$('reset').onclick = () => {
  $('details').innerHTML =
    `<p>This ends the current practice and removes your preferences, saved rhythm, sessions and old hold records from this device.${window.Android?.keepProgress ? ' Your phone’s backup is emptied the next time it runs.' : ''} Locked copies you saved stay where you put them.</p><button class="primary wide" id="cancelReset">Keep my data</button><button class="chip wide" id="confirmReset">Erase local data</button>`
  $('cancelReset').onclick = () => modal('preferences', 'Settings')
  $('confirmReset').onclick = () => {
    window.Android?.chooseRoutine?.(0)
    window.Android?.clearCards?.()
    widgetTold = ''
    let erased = true
    try {
      for (const key of ['preferences', 'rhythm', 'sessions', 'bolt', 'th', 'path', 'introduced', 'hasSelectedCharacter', 'savedRhythms', 'letterRead', 'meeting', 'rev', 'schema', 'build', 'open', 'openAt', ...plus.KEYS, ...vault.KEYS.map((key) => key + '.damaged')])
        localStorage.removeItem(key)
    } catch {
      erased = false
    }
    pathChoice = PranatmaFactory.restoreProgress(null)
    plus.forget()
    journey.reset()
    $('tones').textContent = ''
    showColours()
    historyLog.length = setAside.length = 0
    for (const slot of keep.SLOTS) shelfOf()?.write(slot, '{}')
    historySaved = true
    updateHistory()
    draft = null
    savedRhythms = []
    editing = null
    Object.assign(settings, initialSettings, { lengths: {}, light: isDay() })
    sheet.close()
    apply(defaults)
    changeTab('sanctuary')
    refreshSettings()
    writeCopy()
    journey.open()
    announce(erased ? 'Local data reset' : 'Storage unavailable. Reset this session only.')
  }
  modal('details', 'Reset local data?')
  $('cancelReset').focus()
}

// The app was closed in the middle of a practice. Whatever was breathed is added once, as interrupted.
function rescueSession() {
  let text = '', clock = ''
  try {
    const phone = (window.Android?.openSession?.() || '').split('\n')
    text = phone[0] || localStorage.getItem('open')
    clock = (phone[0] && phone[1]) || localStorage.getItem('openAt')
    if (!text) return null
  } catch {
    return null
  }
  const found = keep.salvage(text, clock, Date.now())
  let fresh = null
  if (found && usable(found.record) && !historyLog.some((r) => r.key === found.key)) {
    fresh = found
    const prior = pathChoice.lessons.length
    storePath(PranatmaFactory.recordDay(pathChoice, {
      id: found.key,
      day: PranatmaFactory.localDay(new Date(found.when)),
      source: found.lesson ? 'lesson' : 'general',
      seconds: found.seconds,
    }))
    found.advanced = pathChoice.lessons.length > prior
    addRecord(found.record)
    if (found.planned) plus.finished()
    writeCopy()
  }
  // Only once it is in History may the note about it go.
  if (historySaved) {
    jot('open', '')
    jot('openAt', '')
    window.Android?.keepSession?.('')
  }
  return fresh
}

// Widget IDs 0 and 1 are permanently retired. All links wait for Begin.
// An invalid saved rhythm takes precedence over shortcut requests.
function launch(review, id) {
  const retired = review || id === 0 || id === 1
  const practiceId = [null, null, 1, 4, 0, 3, 5][id]
  apply(
    retired ? defaults : practiceId !== null && practiceId !== undefined ? preset(practiceId) : config,
  )
  if (retired) choosePractice(true)
}
refreshSettings()
const widgetId = () => Number(/^#preset=([0-6])$/.exec(location.hash)?.[1] ?? -1)
launch(reviewRhythm, widgetId())
window.openSection = (id) => {
  if (!['path', 'studio', 'explore', 'minute', 'lights-low', 'begin-today', 'begin-minute'].includes(id)) return
  if (id.startsWith('begin') && session?.carried) return announce('Your practice is still open here.')
  if (session) {
    pause()
    announce('Resume or end this practice first.')
    return
  }
  // A tap outside the app is a fresh wish. It wins over a sheet left open from the last visit.
  if ($('discovery').open) {
    if (!pathChoice.character && !id.startsWith('begin')) return
    journey.reset()
  }
  if (daily.open) leaveDaily()
  if (sheet.open) {
    if ($('reflection')?.value.trim()) $('saveReflection').click()
    sheet.close()
  }
  if (id.startsWith('begin')) return trail.beginNow(id.slice(6))
  if (id === 'minute' || id === 'lights-low') return trail.openBreak(id)
  changeTab(id === 'path' ? 'practice' : id === 'studio' ? 'sanctuary' : 'explore')
}
window.openPreset = (id) => {
  if (!Number.isInteger(id) || id < 0 || id > 6) return
  if (session) {
    pause()
    announce('End this practice before choosing another.')
    return
  }
  if (!pathChoice.character || daily.open) return
  if ($('discovery').open) journey.reset()
  sheet.close()
  changeTab('sanctuary')
  launch(false, id)
}
window.addEventListener('hashchange', () => window.openPreset(widgetId()))
const arrival = performance.now()
if (!session && !reduced() && settings.view === 'bloom') idleFrame = requestAnimationFrame(welcome)

const rescued = rescueSession()
journey.init()
trail.init()
guideReady = true
if (tab === 'sanctuary') render()
if (window.Android?.routine && pathChoice.character && savedPath && !location.hash && !read('introduced', false) && !sheet.open)
  setupDaily(() => {})
const asked = /^#begin=(today|minute)$/.exec(location.hash)?.[1]
if (asked) trail.beginNow(asked)
else if (!recovery) beginRitual()
matchBars()
document.addEventListener('visibilitychange', followDay)
window.addEventListener('focus', followDay)
setInterval(followDay, 60000)
window.pranatmaReady = true
keepCopy()
if (returned || mended) setTimeout(() => announce('Welcome back. Your progress is here.'), recovery ? 0 : 4500)
else if (rescued) setTimeout(() => session || announce((rescued.record.ended === 'completed' ? 'Your last practice is saved · ' : 'Your last practice was cut short. Saved · ') + clock(Math.floor(rescued.seconds)) + '.', 5000), recovery ? 0 : 4500)
tellReturn()
