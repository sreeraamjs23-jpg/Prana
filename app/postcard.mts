import type { Card } from './stats.mts'
export const WIDTH = 1080, HEIGHT = 1920, MARGIN = 96
const SHORE = 1170
type Look = 'dusk' | 'dawn'
type Options = {
  look: Look; link: string
  /** The picture in the middle, and a small character beside it. */
  relic?: CanvasImageSource; crest?: CanvasImageSource
  /** How many of the 21 stars are lit, if this card is about the path. */
  ring?: number; laurel?: boolean
  /** A small repeating tile of paper grain. */
  grain?: CanvasImageSource
}
const looks = {
  dusk: {
    sky: ['#070d19', '#15182a', '#4a3440', '#b9783f'], ridges: ['#5b4038', '#3a2c38', '#20213a', '#101a2c'],
    water: '#0a1322', ink: '#fff3dd', gold: '#ffd18d', quiet: '#dccfbd', halo: '255,196,120', star: '#fff1d9',
  },
  dawn: {
    sky: ['#f8efdf', '#fbe4c6', '#f6c795', '#ee9f6b'], ridges: ['#dba078', '#c08466', '#9d6a5c', '#7a5250'],
    water: '#fbf1e2', ink: '#3a2418', gold: '#8a4a14', quiet: '#5d4433', halo: '255,250,232', star: '#ffffff',
  },
}
/** Shrinks a line until it fits, so a long name is never cut or squeezed. */
export function fit(ctx: CanvasRenderingContext2D, text: string, size: number, face: string, weight = 500, room = WIDTH - 2 * MARGIN) {
  ctx.font = `${weight} ${size}px ${face}`
  const width = ctx.measureText(text).width
  if (width > room) ctx.font = `${weight} ${Math.floor((size * room) / width * 10) / 10}px ${face}`
}
export function paint(ctx: CanvasRenderingContext2D, card: Card, options: Options) {
  const { look, link, relic, crest, ring, laurel, grain } = options
  const tone = looks[look]
  const sky = ctx.createLinearGradient(0, 0, 0, SHORE)
  tone.sky.forEach((c, i) => sky.addColorStop([0, 0.42, 0.76, 1][i]!, c))
  ctx.fillStyle = sky
  ctx.fillRect(0, 0, WIDTH, HEIGHT)
  const dot = (x: number, y: number, r: number) => {
    ctx.beginPath()
    ctx.arc(x, y, r, 0, Math.PI * 2)
    ctx.fill()
  }
  ctx.fillStyle = tone.star
  for (let i = 1; i <= 150; i++) {
    ctx.globalAlpha = i % 5 ? 0.35 : 0.85
    dot((i * 787) % WIDTH, (i * i * 19) % 900, (i % 3) * 0.7 + 0.6)
  }
  ctx.globalAlpha = 1
  // A soft light behind the picture.
  const cx = WIDTH / 2, cy = 640
  const halo = ctx.createRadialGradient(cx, cy, 40, cx, cy, 520)
  halo.addColorStop(0, `rgba(${tone.halo},.6)`)
  halo.addColorStop(0.45, `rgba(${tone.halo},.2)`)
  halo.addColorStop(1, `rgba(${tone.halo},0)`)
  ctx.fillStyle = halo
  ctx.fillRect(0, 0, WIDTH, SHORE)
  // The hills, then the same hills again in the lake.
  const hills = (y: (height: number) => number) => {
    tone.ridges.forEach((color, i) => {
      ctx.beginPath()
      ctx.moveTo(0, SHORE)
      for (let x = 0; x <= WIDTH; x += 9) {
        const rise = 170 - i * 45 + (52 - i * 8) * Math.sin(x / (170 - i * 22) + i * 2.1) + 14 * Math.sin(x / 41 + i * 4) + 4 * Math.sin(x / 11 + i)
        ctx.lineTo(x, y(Math.max(6, rise)))
      }
      ctx.lineTo(WIDTH, SHORE)
      ctx.closePath()
      ctx.fillStyle = color
      ctx.fill()
    })
  }
  hills((h) => SHORE - h)
  const lake = ctx.createLinearGradient(0, SHORE, 0, HEIGHT)
  lake.addColorStop(0, tone.sky[3]!)
  lake.addColorStop(0.16, tone.sky[2]!)
  lake.addColorStop(0.42, tone.water)
  lake.addColorStop(1, tone.water)
  ctx.fillStyle = lake
  ctx.fillRect(0, SHORE, WIDTH, HEIGHT - SHORE)
  ctx.globalAlpha = 0.45
  hills((h) => SHORE + h * 0.62)
  ctx.globalAlpha = 1
  const depth = ctx.createLinearGradient(0, SHORE, 0, SHORE + 170)
  depth.addColorStop(0, tone.water + '00')
  depth.addColorStop(1, tone.water)
  ctx.fillStyle = depth
  ctx.fillRect(0, SHORE, WIDTH, HEIGHT - SHORE)
  ctx.strokeStyle = tone.gold
  ctx.lineWidth = 2
  for (let i = 0; i < 9; i++) {
    const wide = 300 - i * 24, y = SHORE + 5 + i * i * 2.1
    ctx.globalAlpha = 0.5 - i * 0.045
    ctx.beginPath()
    ctx.moveTo(cx - wide + ((i * 67) % 50), y)
    ctx.lineTo(cx + wide - ((i * 41) % 60), y)
    ctx.stroke()
  }
  ctx.globalAlpha = 1
  // Rings with one star for each day of the path.
  const circle = (r: number, alpha: number) => {
    ctx.globalAlpha = alpha
    ctx.beginPath()
    ctx.arc(cx, cy, r, 0, Math.PI * 2)
    ctx.stroke()
  }
  circle(322, 0.5)
  circle(352, 0.28)
  circle(430, 0.14)
  ctx.fillStyle = tone.gold
  for (let i = 0; i < 21; i++) {
    const angle = (i / 21) * Math.PI * 2 - Math.PI / 2, lit = ring === undefined || i < ring
    ctx.globalAlpha = lit ? 1 : 0.35
    dot(cx + 352 * Math.cos(angle), cy + 352 * Math.sin(angle), lit && ring !== undefined ? 7 : 3.5)
  }
  ctx.globalAlpha = 1
  if (relic) ctx.drawImage(relic, cx - 280, cy - 280, 560, 560)
  if (laurel) for (const side of [-1, 1]) for (let i = 0; i < 9; i++) {
    const angle = Math.PI / 2 - side * (0.16 + i * 0.15)
    ctx.save()
    ctx.translate(cx + 304 * Math.cos(angle), cy + 304 * Math.sin(angle))
    ctx.rotate(angle - side * 0.95)
    ctx.beginPath()
    ctx.ellipse(0, 0, 27 - i, 9, 0, 0, Math.PI * 2)
    ctx.fill()
    ctx.restore()
  }
  if (crest) ctx.drawImage(crest, cx + 180, cy + 170, 170, 170)
  // The lotus mark.
  ctx.save()
  ctx.translate(cx, 172)
  ctx.lineWidth = 3
  for (const angle of [-64, -32, 0, 32, 64]) {
    ctx.save()
    ctx.rotate((angle * Math.PI) / 180)
    ctx.beginPath()
    ctx.moveTo(0, 0)
    ctx.quadraticCurveTo(-26, -24, 0, -54)
    ctx.quadraticCurveTo(26, -24, 0, 0)
    ctx.stroke()
    ctx.restore()
  }
  ctx.restore()
  ctx.textAlign = 'center'
  const line = (text: string, y: number, size: number, face: string, color: string, weight = 500) => {
    fit(ctx, text, size, face, weight)
    ctx.fillStyle = color
    ctx.fillText(text, cx, y)
  }
  line('Prāṇātma', 246, 58, 'Lora', tone.ink)
  line(card.eyebrow, 1338, 40, 'DM', tone.gold)
  card.big.forEach((text, i) => line(text, 1455 + i * 112, 104, 'Lora', tone.ink))
  card.small.forEach((text, i) => line(text, 1650 + i * 50, 38, 'DM', tone.quiet))
  line(link.replace(/^https:\/\/|\/$/g, ''), 1812, 38, 'DM', tone.gold)
  if (grain) {
    ctx.globalAlpha = look === 'dawn' ? 0.05 : 0.04
    for (let y = 0; y < HEIGHT; y += 128) for (let x = 0; x < WIDTH; x += 128) ctx.drawImage(grain, x, y)
    ctx.globalAlpha = 1
  }
  ctx.strokeStyle = tone.gold
  ctx.lineWidth = 2
  ctx.globalAlpha = 0.7
  const inset = 44, r = 44
  ctx.beginPath()
  ctx.moveTo(inset + r, inset)
  ctx.arcTo(WIDTH - inset, inset, WIDTH - inset, HEIGHT - inset, r)
  ctx.arcTo(WIDTH - inset, HEIGHT - inset, inset, HEIGHT - inset, r)
  ctx.arcTo(inset, HEIGHT - inset, inset, inset, r)
  ctx.arcTo(inset, inset, WIDTH - inset, inset, r)
  ctx.closePath()
  ctx.stroke()
  ctx.globalAlpha = 1
}
