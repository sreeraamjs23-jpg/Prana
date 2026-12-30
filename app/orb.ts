import { motion, weave } from './motion.mjs'

const tau = 2 * Math.PI
type Stops = [number, string][]

function sheet(side: number) {
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = side
  const ink = canvas.getContext('2d')
  if (!ink) throw new Error('Canvas unavailable')
  ink.setTransform(side / 520, 0, 0, side / 520, side / 2, side / 2)
  return { canvas, ink }
}

function glow(side: number, stops: Stops) {
  const { canvas, ink } = sheet(side)
  const g = ink.createRadialGradient(0, 0, 0, 0, 0, 260)
  for (const [t, color] of stops) g.addColorStop(t, color)
  ink.fillStyle = g
  ink.fillRect(-260, -260, 520, 520)
  return canvas
}

// The glows and silk are painted once per theme and character. A frame only
// moves and fades those layers, so there is no per-frame blur or line work.
export class Orb {
  private canvas: HTMLCanvasElement
  private ink: CanvasRenderingContext2D
  private side = 0
  private small = false
  private look = ''
  private last = ''
  private aura!: HTMLCanvasElement
  private ember!: HTMLCanvasElement
  private silk: HTMLCanvasElement[] = []
  constructor(canvas: HTMLCanvasElement) {
    const ink = canvas.getContext('2d')
    if (!ink) throw new Error('Canvas unavailable')
    this.canvas = canvas
    this.ink = ink
  }
  resize(cssSize: number, compact = this.small) {
    const side = Math.min(
      compact ? 460 : 960,
      Math.round(cssSize * 1.3 * Math.min(compact ? 1.25 : 2, Math.max(devicePixelRatio, 1.5))),
    )
    if (!side || (this.side === side && this.small === compact)) return
    this.small = compact
    this.canvas.width = this.canvas.height = this.side = side
    this.look = this.last = ''
  }
  private prepare(light: boolean, character: string | null) {
    const look = light + '/' + character
    if (this.look === look) return
    this.look = look
    this.aura = glow(256, light
      ? [[0, '#ffe9c0'], [0.5, '#ffc97cb0'], [0.72, '#ffbb6048'], [1, '#ffa83a00']]
      : [[0, '#3a261c'], [0.3, '#472d1fee'], [0.5, '#a6521790'], [0.68, '#eb852230'], [1, '#ffa02200']])
    this.ember = glow(256, light
      ? [[0, '#fffaf0'], [0.46, '#fff0d2'], [0.7, '#ffd08a90'], [1, '#ffbe6000']]
      : [[0, '#59301a'], [0.4, '#7a3f18'], [0.62, '#c4691f90'], [1, '#ee912800']])
    const w = weave(character)
    this.silk = [0, 1].map((layer) => {
      const { canvas, ink: c } = sheet(this.side)
      const count = (layer ? 38 : 54) >> (this.small ? 1 : 0)
      const n = w.folds[layer]!, other = w.folds[1 - layer]!
      const deep = w.depth[layer]!, soft = w.depth[1 - layer]! * 0.6
      c.globalCompositeOperation = light ? 'source-over' : 'lighter'
      c.strokeStyle = light ? (layer ? '#8f3408' : '#b54c0c') : layer ? '#ff8f30' : '#ffc472'
      for (let i = 0; i < count; i++) {
        const f = i / (count - 1), edge = i % 9 === 0
        c.lineWidth = (edge ? 1.15 : 0.6) * (this.small ? 1.6 : 1)
        c.globalAlpha = (0.2 + 0.55 * Math.sin(f * Math.PI) ** 2) * (edge ? 0.95 : 0.62)
        c.beginPath()
        for (let k = 0; k <= 240; k++) {
          const a = (k * tau) / 240
          const r = 104 + 46 * f +
            deep * Math.sin(n * a + f * w.twist + layer * 2.2) +
            soft * Math.cos(other * a - f * w.twist * 0.7)
          c[k ? 'lineTo' : 'moveTo'](r * Math.cos(a), r * Math.sin(a))
        }
        c.closePath()
        c.stroke()
      }
      return canvas
    })
  }
  private lay(layer: HTMLCanvasElement, scale: number, degrees: number, x: number, alpha: number) {
    const c = this.ink, unit = this.side / 520, a = (degrees * Math.PI) / 180
    const cos = Math.cos(a) * scale * unit, sin = Math.sin(a) * scale * unit
    c.setTransform(cos, sin, -sin, cos, this.side / 2 + x * unit, this.side / 2)
    c.globalAlpha = Math.min(1, alpha)
    c.drawImage(layer, -260, -260, 520, 520)
  }
  /**
   * `still` is progress through a hold or pause, otherwise -1. `turn` is progress
   * through the ripple that marks a new phase, otherwise -1.
   */
  draw(level: number, out: boolean, light: boolean, character: string | null, still = -1, turn = -1) {
    if (!this.side) return
    const key = [level, out, light, character, still, turn].join('/')
    if (key === this.last) return
    this.last = key
    this.prepare(light, character)
    const c = this.ink, m = motion(weave(character), level, out), unit = this.side / 520
    c.setTransform(1, 0, 0, 1, 0, 0)
    c.globalCompositeOperation = 'source-over'
    c.globalAlpha = 1
    c.clearRect(0, 0, this.side, this.side)
    this.lay(this.aura, m.scale * 0.94, 0, 0, 1)
    this.lay(this.ember, m.inner * 0.6, 0, 0, m.ember)
    if (!light) c.globalCompositeOperation = 'lighter'
    this.lay(this.silk[0]!, m.scale, m.turn[0], -m.apart, m.silk)
    this.lay(this.silk[1]!, m.inner, m.turn[1], m.apart, m.silk * 0.9)
    c.setTransform(unit, 0, 0, unit, this.side / 2, this.side / 2)
    c.strokeStyle = light ? '#8a3a08' : '#ffe3a8'
    c.lineCap = 'round'
    // A hold keeps the silk still. One thread of light travels the rim instead.
    if (still >= 0 && still < 1) {
      const from = -tau / 4 + tau * still
      c.lineWidth = 2
      for (let i = 0; i < 6; i++) {
        c.globalAlpha = Math.sin(Math.PI * still) * (0.75 - i * 0.12)
        c.beginPath()
        c.arc(0, 0, 160 * m.scale, from - 0.09 * (i + 1), from - 0.09 * i)
        c.stroke()
      }
    }
    if (turn >= 0 && turn < 1) {
      c.lineWidth = 1.5
      c.globalAlpha = 0.45 * (1 - turn) ** 2
      c.beginPath()
      c.arc(0, 0, (150 + 30 * turn) * m.scale, 0, tau)
      c.stroke()
    }
  }
}
