'use strict'
// The sound under a session: a limiter for everything, a background that breathes, and recordings.
const { sounds } = PranatmaFactory
let gate
/** Every sound leaves through one limiter, so layers can never add up to something harsh. */
function outlet() {
  if (!context.createDynamicsCompressor) return context.destination
  if (gate?.context === context) return gate
  gate = context.createDynamicsCompressor()
  gate.threshold.value = -16
  gate.knee.value = 8
  gate.ratio.value = 14
  gate.attack.value = 0.004
  gate.release.value = 0.25
  // The browser lifts a compressed sound back up. This takes that lift away again.
  const trim = context.createGain()
  trim.gain.value = 0.55
  gate.connect(trim).connect(context.destination)
  return gate
}
let room
/** A small, soft room for bowls and bells. */
function hall() {
  if (!context.createConvolver) return null
  if (room?.context === context) return room
  const length = Math.round(context.sampleRate * 1.6), ir = context.createBuffer(2, length, context.sampleRate)
  for (const c of [0, 1]) {
    const data = ir.getChannelData(c)
    let soft = 0
    for (let i = 0; i < length; i++) {
      soft += 0.35 * (Math.random() * 2 - 1 - soft)
      data[i] = soft * Math.pow(1 - i / length, 3)
    }
  }
  room = context.createConvolver()
  room.buffer = ir
  const wet = context.createGain()
  wet.gain.value = 0.3
  room.connect(wet).connect(outlet())
  return room
}

const bed = (() => {
  // Two loops at most, kept so that a change of screen costs nothing.
  const drawn = new Map()
  let live = null,
    asked = 0,
    trial = 0,
    guest = null
  const who = () => session?.trial?.id || session?.entry?.character || guest || pathChoice.character
  const chosen = () => settings.bed === 'auto'
    ? sounds.suited({ ...session?.entry, character: who() })
    : [...new Set([settings.bed, settings.blend])].filter((id) => sounds.beds[id])
  const root = () => sounds.tonic(who())
  const recipes = () => chosen().map((id) => sounds.recipe(id, root()))
  const wanted = () => !!((session && !session.timer.paused && !plan.silent && !away) || trial || (guest !== null && !session && !document.hidden)) && audible() && !!chosen().length && settings.depth > 0
  const loudness = () => (settings.volume / 100) * (settings.depth / 100)
  // Draws a layer at a time and lets the screen breathe in between.
  function draw(text, done) {
    if (drawn.has(text)) return done(drawn.get(text))
    const work = sounds.drawing(text)
    const go = () => {
      const { value } = work.next()
      if (!value) return setTimeout(go, 0)
      const buffer = context.createBuffer(2, value[0].length, sounds.LOOP_RATE)
      value.forEach((data, i) => buffer.copyToChannel(data, i))
      drawn.set(text, buffer)
      while (drawn.size > 3) drawn.delete(drawn.keys().next().value)
      done(buffer)
    }
    setTimeout(go, 0)
  }
  function stop(seconds = 0.35) {
    asked++
    if (!live) return
    const { out, sources } = live
    live = null
    out.gain.setTargetAtTime(0, context.currentTime, seconds / 3)
    for (const source of sources) source.stop(context.currentTime + seconds * 2)
  }
  function start() {
    const texts = recipes(), key = texts.join('/')
    context ??= new AudioContext()
    if (context.state === 'suspended') context.resume().catch(() => {})
    const out = context.createGain(), breath = context.createGain(), veil = context.createBiquadFilter()
    veil.type = 'lowpass'
    const floor = sounds.opening(4, sounds.depthOf(chosen()))
    breath.gain.value = floor
    veil.frequency.value = shade(floor)
    out.gain.value = 0
    out.gain.setTargetAtTime(loudness(), context.currentTime, 0.4)
    breath.connect(veil).connect(out).connect(outlet())
    const mine = (live = { key, out, breath, veil, sources: [] })
    const turn = ++asked
    for (const text of texts)
      draw(text, (buffer) => {
        if (turn !== asked || live !== mine) return
        const source = context.createBufferSource(), level = context.createGain()
        source.buffer = buffer
        source.loop = true
        level.gain.value = 0
        level.gain.setTargetAtTime(texts.length > 1 ? 0.7 : 1, context.currentTime, 0.4)
        source.connect(level).connect(breath)
        source.start()
        mine.sources.push(source)
      })
  }
  const shade = (open) => 500 + 5200 * open * open
  return {
    recipes, wanted, chosen,
    playing: () => !!live,
    /** A sound someone asked for outside a practice: a test in Settings or the welcome light. */
    asked: () => !!trial || guest !== null,
    /** The first opening has sound of its own, before any session. Null lets it go. */
    host(character) {
      if (guest === character) return
      guest = character
      // A practice that starts in the same breath carries the sound on.
      setTimeout(() => this.sync(1.6), 0)
    },
    /** Brings the sound in line with the session. Safe to call at any time. */
    sync(fade) {
      if (!window.AudioContext) return
      try {
        if (!wanted()) return stop(fade)
        if (live && live.key !== recipes().join('/')) stop(0.6)
        if (!live) start()
        else live.out.gain.setTargetAtTime(loudness(), context.currentTime, 0.08)
      } catch { live = null /* The guide and vibration never depend on this. */ }
    },
    /** The background opens through a breath in and settles through a breath out. */
    breathe(kind, seconds) {
      if (!live) return
      if (context.state === 'suspended') context.resume().catch(() => {})
      const open = sounds.opening(kind, sounds.depthOf(chosen()))
      const pace = Math.max(0.15, seconds / 2.5)
      live.breath.gain.setTargetAtTime(open, context.currentTime, pace)
      live.veil.frequency.setTargetAtTime(shade(open), context.currentTime, pace)
    },
    /** One slow breath in Settings. */
    preview() {
      clearTimeout(trial)
      if (session && !session.timer.paused) return
      const finish = () => { trial = 0; bed.sync(1.2) }
      const turns = [[0, 0], [2, 4000]]
      trial = setTimeout(finish, 8600)
      this.sync()
      for (const [kind, wait] of turns) {
        const mine = trial
        setTimeout(() => {
          if (mine !== trial) return
          this.breathe(kind, 4)
          cue({ kind, cycle: 1 }, 4, true)
        }, wait + 120)
      }
    },
    quiet() {
      clearTimeout(trial)
      trial = 0
      this.sync(0.3)
    },
  }
})()

/** Plays a bundled recording. False when this build does not have it, so a drawn sound can take over. */
// A bowl and a voice may overlap. Two voices never do.
const speaking = {}
const channel = (file) => file.startsWith('voice/') ? 'voice' : 'bell'
function say(file, level = 1) {
  if (!file || !sounds.clips.includes(file) || !audible()) return false
  try {
    hushVoice(channel(file))
    const clip = speaking[channel(file)] = new Audio(file)
    clip.volume = Math.min(1, (settings.volume / 100) * level)
    clip.play().catch(() => {})
    return true
  } catch { return false }
}
function hushVoice(...only) {
  for (const name of only.length ? only : Object.keys(speaking)) {
    const clip = speaking[name]
    delete speaking[name]
    if (!clip) continue
    // A short fade, because a cut voice is startling.
    let left = 6
    const fade = setInterval(() => {
      clip.volume *= 0.6
      if (--left) return
      clearInterval(fade)
      clip.pause()
    }, 40)
  }
}
const OM_TONES = [[136.1,0,.9,5.6,.16],[136.6,0,1,5.4,.08],[272.2,0,.5,4.6,.09],[408.3,.1,.45,3.2,.05],[544.4,.1,.4,2.4,.035],[680.5,.1,.4,1.8,.02]]
/** The sound that opens and closes a practice, and what to draw when there is no recording. */
function threshold(closing = false) {
  if (!settings.om) return { files: [sounds.chants.bowl], tones: CHIMES.bell }
  return { files: closing ? [sounds.chants.peace, sounds.chants.three, sounds.chants.om] : [sounds.chants.om], tones: OM_TONES }
}
const recording = (files) => files.find((file) => sounds.clips.includes(file))
