import { pose, radius } from './folds.mjs'

const tau = 2 * Math.PI
type Ink = CanvasRenderingContext2D
function mask(stops: [number, string][], size = 512) {
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = size
  const ink = canvas.getContext('2d')!
  const r = size / 2
  const g = ink.createRadialGradient(r, r, 0, r, r, r)
  for (const [t, color] of stops) g.addColorStop(t, color)
  ink.fillStyle = g
  ink.fillRect(0, 0, size, size)
  return canvas
}

function dust() {
  let seed = 6231
  const rand = () => (seed = Math.imul(16807, seed) >>> 0) / 4294967296
  return Array.from({ length: 420 }, () => ({
    angle: rand() * tau,
    u: rand(),
    size: 0.29 + 0.91 * rand() ** 4,
    alpha: 0.1 + 0.87 * rand(),
  }))
}

// Contours and light are functions of a single clock sample, including after
// interruptions. No particle simulation or integration of previous frames.
export class Bloom {
  private ink: Ink
  private canvas: HTMLCanvasElement
  private x = new Float32Array(73)
  private y = new Float32Array(73)
  private stars = dust()
  private core = mask([
    [0, '#25191b'],
    [0.48, '#3c2016'],
    [0.62, '#763711ce'],
    [0.79, '#c05b1039'],
    [1, '#f87f0000'],
  ])
  private dawn = mask([
    [0, '#fff7e4'],
    [0.52, '#ffe7b9'],
    [0.74, '#ffba56'],
    [1, '#ffac3200'],
  ])
  private glow = mask(
    [
      [0, '#ff9b3cbb'],
      [0.33, '#fa66074d'],
      [1, '#ff550000'],
    ],
    128,
  )
  private spark = mask(
    [
      [0, '#ffffdd'],
      [0.08, '#fff0aaee'],
      [0.18, '#ffb95685'],
      [0.4, '#ff94082a'],
      [1, '#ffa20000'],
    ],
    64,
  )
  private side = 0
  private small = false
  private last = ''
  constructor(canvas: HTMLCanvasElement) {
    this.canvas = canvas
    const c = canvas.getContext('2d')
    if (!c) throw new Error('Canvas unavailable')
    this.ink = c
  }
  resize(cssSize: number, compact = this.small) {
    this.small = compact
    const side = Math.min(
      compact ? 460 : 920,
      Math.round(cssSize * Math.min(compact ? 1.25 : 2.5, Math.max(devicePixelRatio, 1.5))),
    )
    if (!side || this.side === side) return
    this.canvas.width = this.canvas.height = this.side = side
    this.ink.setTransform(side / 480, 0, 0, side / 480, side / 2, side / 2)
    this.last = ''
  }
  private stamp(sprite: HTMLCanvasElement, a: number, r: number, w: number, alpha: number) {
    this.ink.globalAlpha = alpha
    this.ink.drawImage(sprite, Math.cos(a) * r - w, Math.sin(a) * r - w, w * 2, w * 2)
  }
  private thread(p: ReturnType<typeof pose>, s: number, layer: number) {
    const { x, y, ink: c } = this
    const n = this.small ? 42 : 60
    for (let i = 0; i < n; i++) {
      const a = (i * tau) / n
      const r = radius(p, a, s, layer)
      x[i] = r * Math.cos(a)
      y[i] = r * Math.sin(a)
    }
    x[n] = x[0]!
    y[n] = y[0]!
    c.beginPath()
    c.moveTo((x[n - 1]! + x[0]!) / 2, (y[n - 1]! + y[0]!) / 2)
    for (let i = 0; i < n; i++) {
      c.quadraticCurveTo(x[i]!, y[i]!, (x[i]! + x[i + 1]!) / 2, (y[i]! + y[i + 1]!) / 2)
    }
    c.closePath()
    c.stroke()
  }
  draw(level: number, out: boolean, light: boolean, glint = 0) {
    const key = [level, out, light, glint].join('/')
    if (this.last === key || !this.side) return
    this.last = key
    const p = pose(level, out)
    const c = this.ink
    c.globalAlpha = 1
    c.globalCompositeOperation = 'source-over'
    c.clearRect(-240, -240, 480, 480)
    const size = p.outer + 58 - 19 * level
    c.drawImage(light ? this.dawn : this.core, -size, -size, 2 * size, 2 * size)
    const shine = p.inner + 8 + (p.outer - p.inner - 12) * p.light
    if (!light) {
      c.globalCompositeOperation = 'lighter'
      for (let i = 0; i < 12; i++) this.stamp(this.glow, (i * tau) / 12, shine, 65, 0.34)
    }
    const count = this.small ? 16 : 28
    for (let layer = 0; layer < 2; layer++) {
      c.strokeStyle = light ? (layer ? '#963408' : '#be520d') : layer ? '#ff952e' : '#ffcb76'
      for (let i = 0; i <= count; i++) {
        const s = i / count
        const edge = i % (count / 4) === 0
        c.lineWidth = (edge ? 0.94 : 0.47) * (this.small ? 2.05 : 1.48)
        c.globalAlpha =
          (0.23 + 0.38 * Math.sin(s * Math.PI) ** 2 + (edge ? 0.14 : 0)) * (light ? 0.81 : 1)
        this.thread(p, s, layer)
      }
    }
    c.strokeStyle = light ? '#ffedbf' : '#ffda89'
    c.globalAlpha = 0.88
    c.lineWidth = 1.05
    this.thread(p, 0.12 + 0.83 * p.light, 0)
    c.fillStyle = light ? '#9e420d' : '#ffca74'
    for (let i = 0; i < (this.small ? 120 : this.stars.length); i++) {
      const { angle, u, size, alpha } = this.stars[i]!
      const r = p.inner + u * (p.outer - p.inner + 28 - 18 * level) + 4 * Math.cos(3 * angle + level)
      const a = angle + 0.18 * p.curl * (u - 0.5)
      if (!light && size > 0.91) {
        this.stamp(this.spark, a, r, 8, alpha)
      } else {
        c.globalAlpha = alpha
        c.fillRect(r * Math.cos(a) - size, r * Math.sin(a) - size, 2 * size, 2 * size)
      }
    }
    if (!light) {
      for (let i = 0; i < 6; i++) {
        const a = ((i + 0.21 + 0.44 * p.light) * tau) / 6
        this.stamp(this.spark, a, radius(p, a, 0.12 + 0.83 * p.light, 0), 17, 0.85)
      }
    }
    if (glint > 0 && glint < 1) {
      const a = -2.5 + glint * 2.8
      this.stamp(this.spark, a, radius(p, a, 0.86, 0), 32, Math.sin(Math.PI * glint))
    }
  }
}
