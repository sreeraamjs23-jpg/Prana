'use strict'
// Shared, local sonic identity. A suspended browser context waits for a user gesture.
function audible() {
  return !document.hidden && !settings.muted && settings.volume && !pathChoice.quiet &&
    (window.Android?.soundAllowed?.() ?? true)
}
function softTap(turn = false) {
  if (settings.haptic && !document.hidden && (window.Android?.soundAllowed?.() ?? true))
    PranatmaFactory.pulse(window, turn ? 'turn' : 'tap', 'soft')
}
const CHIMES = {
  start: [[110,0,.24,1.8,.16],[110.7,0,.28,1.75,.08],[220,0,.23,1.4,.05],[659.26,.4,.075,1.4,.095],[989,.4,.08,1.2,.04],[1819,.4,.07,.8,.015]],
  rise: [220,330,440,659.26,880].map((hz,i)=>[hz,i*.47,.32,2.65-i*.47,.055]),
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
function shimmer(name) {
  if (!audible() || !window.AudioContext) return
  try {
    context ??= new AudioContext()
    if (context.state === 'suspended') {
      if (name === 'start' && !window.Android) return
      context.resume().catch(() => {})
    }
    hush()
    const bus = signature = context.createGain()
    bus.gain.value = settings.volume / 100
    bus.connect(context.destination)
    const now = context.currentTime
    for (const [hz,delay,attack,length,level] of CHIMES[name]) {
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
function emblem() {
  const threads = Array.from({length:24},(_,i)=>
    `<g transform="rotate(${i*15} 120 120)"><path class="thread" d="M120 28 Q133 65 120 80"/></g>`).join('')
  return `<svg class="seal" viewBox="0 0 240 240" aria-hidden="true">
    <circle class="halo" cx="120" cy="120" r="96"/>
    <g class="threads">${threads}</g>
    <g class="petals">${[-64,-32,0,32,64].map((a)=>`<g transform="rotate(${a} 120 156)"><path d="M120 156 Q83 121 120 78 Q157 121 120 156Z"/></g>`).join('')}</g>
    <path class="star" d="M120 96 Q122 116 135 119 Q122 122 120 142 Q118 122 105 119 Q118 116 120 96Z"/>
    <path d="M90 166 Q120 172 150 166"/>
  </svg>`
}
function beginRitual() {
  const scene = document.createElement('dialog')
  scene.id = 'arrival'
  scene.innerHTML = emblem() + '<strong>Prāṇātma</strong>'
  document.body.append(scene)
  scene.oncancel = e => e.preventDefault()
  scene.showModal()
  const end = () => { scene.close(); scene.remove(); matchBars() }
  scene.onpointerdown = e => {
    if (!e.isPrimary) return
    softTap()
    if (context?.state !== 'running') shimmer('tap')
    if (reduced()) return
    const drop = document.createElement('i')
    drop.style.left = e.clientX + 'px'
    drop.style.top = e.clientY + 'px'
    drop.onanimationend = () => drop.remove()
    scene.append(drop)
  }
  if (!reduced()) {
    shimmer('start')
    setTimeout(() => { if (scene.open && audible()) softTap() },475)
  }
  setTimeout(end, reduced() ? 420 : 2000)
}
document.addEventListener('visibilitychange',()=>{ if(document.hidden) hush() })
