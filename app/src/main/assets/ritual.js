'use strict'
// Shared, local sonic identity. A suspended browser context waits for a user gesture.
/** Why this phone would stay quiet: 'silent', 'zero' media volume, or nothing. Headphones are never silent. */
const phoneQuiet = () => window.Android?.soundBlock?.() || ''
const wantsSound = () => !settings.muted && settings.volume > 0 && !pathChoice.quiet
/** What the speaker button shows. Someone may choose to hear practices on a silent phone. */
function sounding() {
  const why = phoneQuiet()
  return wantsSound() && (!why || why === 'silent' && settings.aloud)
}
// That choice covers what a person starts. The opening and everyday taps still follow the phone.
function audible() {
  return !document.hidden && sounding() && (!phoneQuiet() || !!session || bed.asked())
}
function softTap(turn = false) {
  if (settings.haptic && !document.hidden && !phoneQuiet())
    PranatmaFactory.pulse(window, turn ? 'turn' : 'tap', 'soft')
}
const CHIMES = {
  start: [[110,0,.7,3.4,.15],[110.7,0,.8,3.3,.075],[220,.3,.7,2.8,.05],[659.26,.92,.03,2.2,.09],[989,.94,.04,1.9,.04],[1319,1.55,.06,1.7,.028],[1819,.92,.03,1,.013]],
  rise: [220,330,440,659.26,880].map((hz,i)=>[hz,i*.12,.1,1.5-i*.12,.055]),
  bell: [[293.66,0,.02,2.6,.09],[295.1,0,.03,2.4,.05],[810.5,0,.015,1.5,.022]],
  award: [[293.66,.3,.02,3,.08],[440,.46,.02,2.8,.06],[587.33,.62,.02,2.6,.055],[880,.8,.03,2.3,.035],[1174.66,1,.04,2,.018]],
  tap: [[880,0,.014,.46,.055],[1320,0,.012,.32,.018]],
  turn: [[523.25,0,.02,.75,.04],[784,0,.03,.68,.035]],
}
let signature
function hush() {
  if (!signature) return
  signature.gain.setTargetAtTime(0, context.currentTime, .018)
  signature = null
}
function shimmer(name, closing) {
  if (!audible() || !window.AudioContext) return
  const edge = name === 'bell' ? threshold(closing) : null
  if (edge && say(recording(edge.files))) return
  try {
    context ??= new AudioContext()
    if (context.state === 'suspended') {
      if (name === 'start' && !window.Android) return
      context.resume().catch(() => {})
    }
    hush()
    const bus = signature = context.createGain()
    bus.gain.value = settings.volume / 100
    bus.connect(outlet())
    const now = context.currentTime
    for (const [hz,delay,attack,length,level] of edge?.tones || CHIMES[name]) {
      const voice = context.createOscillator()
      const g = context.createGain()
      voice.frequency.value = hz
      const t = now + delay
      g.gain.setValueAtTime(.0001,t)
      g.gain.linearRampToValueAtTime(level,t+attack)
      g.gain.exponentialRampToValueAtTime(.0001,t+length)
      voice.connect(g).connect(bus)
      voice.start(t)
      voice.stop(t+length)
    }
  } catch { /* Visuals remain independent of audio support. */ }
}
// The opening is one motion: a drop of light meets still water and a lotus opens from it.
// Everything is drawn from the clock alone, so a slow phone drops frames, never the shape.
const PETALS = [[-48,.62,.3],[48,.62,.3],[-16,.8,.3],[16,.8,.3],[-66,.84,.8],[66,.84,.8],[-33,.94,.9],[33,.94,.9],[0,1,1]]
const settleTo = (x) => (x <= 0 ? 0 : 1 - Math.exp(-3.6 * x) * Math.cos(5.2 * x))
const soften = (x) => { const p = Math.min(1, Math.max(0, x)); return p * p * (3 - 2 * p) }
function lotus(canvas) {
  const side = canvas.width = canvas.height = Math.round(Math.min(520, canvas.clientWidth * Math.min(1.5, devicePixelRatio || 1))) || 400
  const flower = document.createElement('canvas')
  flower.width = flower.height = side
  const c = canvas.getContext('2d'), f = flower.getContext('2d')
  if (!c || !f) return () => {}
  const unit = side / 400, water = 236
  const glow = (ink, x, y, r, stops) => {
    if (r <= 0) return
    const g = ink.createRadialGradient(x, y, 0, x, y, r)
    for (const [at, color] of stops) g.addColorStop(at, color)
    ink.fillStyle = g
    ink.fillRect(x - r, y - r, r * 2, r * 2)
  }
  return (t) => {
    for (const ink of [c, f]) {
      ink.setTransform(1, 0, 0, 1, 0, 0)
      ink.globalCompositeOperation = 'source-over'
      ink.globalAlpha = 1
      ink.clearRect(0, 0, side, side)
      ink.setTransform(unit, 0, 0, unit, 0, 0)
    }
    const swell = 1 + .02 * Math.sin((t - 1.6) * 2.2) * soften(t - 1.6)
    f.globalCompositeOperation = 'lighter'
    // The drop gathers, stretches and falls the last little way.
    const fall = Math.max(0, (t - .45) / .45), drop = soften(t / .45) * (1 - soften((t - .9) / .2))
    if (drop > 0) {
      const y = 158 + (water - 158) * Math.min(1, fall * fall)
      f.save()
      f.translate(200, y)
      f.scale(1 - .22 * Math.min(1, fall), 1 + .5 * Math.min(1, fall))
      glow(f, 0, 0, 58 * drop, [[0, '#ffb44d66'], [1, '#ff9a2e00']])
      glow(f, 0, 0, 13 * drop, [[0, '#fffaf0'], [.55, '#ffdf9c'], [1, '#ffb75200']])
      f.restore()
    }
    PETALS.forEach(([angle, size, strength], i) => {
      const age = t - .84 - Math.abs(angle) * .0045 - (strength < .5 ? .18 : 0)
      if (age <= 0) return
      const open = settleTo(age), wave = 3.4 * Math.sin(age * 7 + i) * Math.exp(-age * 1.5)
      const long = 124 * size * open * swell, wide = (15 + 25 * open) * size * swell + wave
      f.save()
      f.translate(200, water - 3)
      f.rotate((angle * open * Math.PI) / 180)
      f.beginPath()
      f.moveTo(0, 0)
      f.bezierCurveTo(-wide * 1.25, -long * .3, -wide + wave, -long * .72, 0, -long)
      f.bezierCurveTo(wide + wave, -long * .72, wide * 1.25, -long * .3, 0, 0)
      const g = f.createLinearGradient(0, 0, 0, -long - 1)
      g.addColorStop(0, '#ff8f2a66')
      g.addColorStop(.55, '#ffab4a2e')
      g.addColorStop(1, '#ffe2ae55')
      f.globalAlpha = strength * Math.min(1, age * 7)
      f.fillStyle = g
      f.fill()
      f.lineWidth = 1.5
      f.strokeStyle = '#ffdca0'
      f.stroke()
      f.restore()
    })
    const lit = settleTo(t - 1.55)
    if (lit > 0) {
      f.save()
      f.translate(200, water - 52)
      glow(f, 0, 0, 62 * lit, [[0, '#ffc970aa'], [.4, '#ff9d3344'], [1, '#ff8a1a00']])
      f.scale(lit, lit)
      f.beginPath()
      f.moveTo(0, -25)
      for (const [x, y] of [[21, 0], [0, 25], [-21, 0], [0, -25]]) f.quadraticCurveTo(0, 0, x, y)
      f.fillStyle = '#fff3d2'
      f.fill()
      f.restore()
    }
    // Light gathers behind the flower, then the flower, then its image in the water.
    glow(c, 200, water - 40, 190, [[0, `rgba(224,122,36,${.34 * soften((t - .9) / 1.1)})`], [1, 'rgba(224,122,36,0)']])
    c.drawImage(flower, 0, 0, 400, 400)
    for (let y = 0; y < 84; y += 6) {
      const drift = Math.sin(y * .24 + t * 4.2) * (.8 + y * .07)
      c.globalAlpha = .34 * (1 - y / 88)
      c.drawImage(flower, 0, (water - y * 1.3 - 7.8) * unit, side, 7.8 * unit, drift, water + y, 400, 6.4)
    }
    c.strokeStyle = '#ffd796'
    for (let i = 0; i < 4; i++) {
      const p = (t - .88 - i * .3) / 2
      if (p <= 0 || p >= 1) continue
      const r = 14 + 182 * (1 - (1 - p) ** 2.4)
      c.globalAlpha = .62 * (1 - p) ** 1.6
      c.lineWidth = 1.9 - 1.2 * p
      c.beginPath()
      c.ellipse(200, water, r, r * .2, 0, 0, 2 * Math.PI)
      c.stroke()
    }
  }
}
const OPENING = 3500
const PARTING = 750
function beginRitual() {
  const still = reduced()
  const scene = document.createElement('dialog')
  scene.id = 'arrival'
  scene.innerHTML = '<canvas aria-hidden="true"></canvas><strong aria-label="Prāṇātma">' +
    [...'Prāṇātma'].map((letter, i) => `<span aria-hidden="true" style="--i:${i}">${letter}</span>`).join('') + '</strong>'
  document.body.append(scene)
  document.body.classList.add('opening')
  scene.oncancel = e => e.preventDefault()
  scene.showModal()
  const canvas = scene.firstChild, draw = lotus(canvas)
  let begun = false
  const end = () => {
    if (!scene.isConnected) return
    scene.close()
    scene.remove()
    document.body.classList.remove('opening')
    matchBars()
  }
  // The flower floats to where the breath will be, and the page appears around it.
  const part = () => {
    if (!scene.open) return
    const from = canvas.getBoundingClientRect()
    const goal = (document.querySelector('#discovery[open] #ember') || $('orb')).getBoundingClientRect()
    if (goal.width && from.width)
      canvas.style.transform = `translate(${goal.x + goal.width / 2 - from.x - from.width / 2}px,${goal.y + goal.height / 2 - from.y - from.height / 2}px) scale(${Math.min(1, goal.width / from.width)})`
    scene.classList.add('leaving')
    document.body.classList.remove('opening')
    matchBars()
  }
  // The clock starts once there is something to see, not while the app is still loading.
  const begin = () => {
    if (begun || !scene.isConnected) return
    begun = true
    scene.classList.add('begun')
    if (still) {
      draw(2.6)
      return void setTimeout(end, 900)
    }
    const start = performance.now()
    const step = (now) => {
      if (!scene.open) return
      draw(Math.max(0, now - start) / 1000)
      requestAnimationFrame(step)
    }
    step(start)
    shimmer('start')
    setTimeout(() => { if (scene.open && audible()) softTap() }, 920)
    setTimeout(part, OPENING - PARTING)
    setTimeout(end, OPENING)
  }
  // It never stands between a person and their breath. Any touch or key opens the app.
  scene.onpointerdown = scene.onkeydown = () => {
    softTap()
    end()
  }
  // Android says when its own launch picture lifts. A browser needs only a painted frame.
  window.unveil = begin
  setTimeout(begin, window.Android ? 1200 : 120)
}
document.addEventListener('visibilitychange',()=>{ if(document.hidden) hush() })
