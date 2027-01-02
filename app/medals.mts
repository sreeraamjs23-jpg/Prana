/*
 * Shields and cups, drawn as real metal: every edge is cut into small faces, and each face is
 * lit by the direction it points. Plain shapes only. No filters, pictures or canvas, so a slow
 * phone paints them like any other icon and they stay sharp on a shared card.
 *
 * To add a shield later, call `medal` with an emblem, a tier, a metal and an enamel. Nothing here
 * knows about days, paths or payment. `shelf.js` decides who has earned what.
 */
export type Tier = 0 | 1 | 2
export type Medal = {
  tier: Tier
  /** One SVG path inside 60 to 140 on both axes. */
  emblem: string
  /** Two or more colours of the metal. Mixed with the bronze, silver or gold of the tier. */
  metal?: string[]
  /** One deep colour for the glass behind the emblem. */
  enamel: string
  /** Lit stones in the rim, 0 to 7. The seventh also lights the crest. */
  gems?: number
  /** Times earned again: laurel, then a jewelled crown, then a halo. */
  level?: number
  /** Still to be earned: the same piece in dark, unlit iron. */
  iron?: boolean
  /** Fewer faces and no engraving, for a picture the size of a thumb. */
  small?: boolean
}
type Point = [number, number]
type Line = { points: Point[]; closed: boolean }
type Ramp = string[]

const TAU = Math.PI * 2
const n1 = (x: number) => String(Math.round(x * 10) / 10)
const rgb = (hex: string) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16))
const hex = (c: number[]) => '#' + c.map((x) => Math.round(Math.min(255, Math.max(0, x))).toString(16).padStart(2, '0')).join('')
export const mix = (a: string, b: string, t: number) => { const x = rgb(a), y = rgb(b); return hex(x.map((v, i) => v + (y[i]! - v) * t)) }
const light = (c: string) => { const [r, g, b] = rgb(c); return r! * 0.3 + g! * 0.59 + b! * 0.11 }

// Darkest to brightest. Real metal jumps between them, which is what makes it look polished.
const TIERS: Ramp[] = [
  ['#2b0f08', '#7c3a1a', '#c67a44', '#f4bb88', '#fff1e0'],
  ['#131c2a', '#4c6278', '#9db3c5', '#e0ebf3', '#ffffff'],
  ['#3d1a05', '#9a5a0e', '#e0a22f', '#ffdf82', '#fffce8'],
]
const IRON: Ramp = ['#0e131c', '#222b39', '#3b4658', '#586579', '#8492a6']
const ramp = (tier: Tier, metal?: string[]): Ramp => {
  if (!metal?.length) return TIERS[tier]!
  const own = [...metal].sort((a, b) => light(a) - light(b)), last = own.length - 1
  return TIERS[tier]!.map((c, i) => mix(c, own[Math.round((i / 4) * last)]!, i && i < 4 ? 0.3 : 0.1))
}
const tint = (r: Ramp, t: number) => {
  const at = Math.min(3.999, Math.max(0, t * 4)), i = Math.floor(at)
  return mix(r[i]!, r[i + 1]!, at - i)
}
// What a face reflects, from facing the light to facing away. The dark band near the middle is the horizon.
const SKY: Point[] = [[-1, 0.5], [-0.72, 0.3], [-0.35, 0.1], [0, 0.26], [0.3, 0.48], [0.5, 0.56], [0.72, 0.84], [1, 1]]
function shade(nx: number, ny: number, nz = 0.5) {
  const size = Math.hypot(nx, ny, nz) || 1, c = (nx * -0.46 + ny * -0.76 + nz * 0.46) / size
  for (let i = 1; i < SKY.length; i++) {
    const [x, y] = SKY[i]!, [x0, y0] = SKY[i - 1]!
    if (c <= x) return y0 + ((y - y0) * (c - x0)) / (x - x0)
  }
  return 1
}

/** Turns M L H V C Q T A Z into points, absolute or relative. */
export function flatten(d: string, step = 4): Line[] {
  const lines: Line[] = []
  const words = d.match(/[a-z]|-?(?:\d+\.?\d*|\.\d+)/gi) || []
  let i = 0, command = '', x = 0, y = 0, bend: Point | null = null, line: Line = { points: [], closed: false }
  const num = () => Number(words[i++])
  const walk = (length: number, at: (t: number) => Point) => {
    const steps = Math.max(2, Math.ceil(length / step))
    for (let k = 1; k <= steps; k++) line.points.push(at(k / steps))
    ;[x, y] = line.points.at(-1)!
  }
  while (i < words.length) {
    if (/[a-z]/i.test(words[i]!)) command = words[i++]!
    const rel = command === command.toLowerCase(), ox = rel ? x : 0, oy = rel ? y : 0
    const before = bend
    bend = null
    switch (command.toUpperCase()) {
      case 'M':
        x = num() + ox; y = num() + oy
        line = { points: [[x, y]], closed: false }
        lines.push(line)
        command = rel ? 'l' : 'L'
        break
      case 'L': case 'H': case 'V': {
        const kind = command.toUpperCase(), fx = x, fy = y
        const tx = kind === 'V' ? x : num() + ox, ty = kind === 'H' ? y : num() + oy
        // Straight runs need no extra points, only their ends.
        line.points.push([tx, ty])
        x = tx; y = ty
        if (tx === fx && ty === fy) line.points.pop()
        break
      }
      case 'Q': case 'T': case 'C': {
        const cubic = command.toUpperCase() === 'C', p: Point[] = [[x, y]]
        // T carries the last bend straight through.
        if (command.toUpperCase() === 'T') p.push(before ? [2 * x - before[0], 2 * y - before[1]] : [x, y])
        for (let k = p.length - 1; k < (cubic ? 3 : 2); k++) p.push([num() + ox, num() + oy])
        if (!cubic) bend = p[1]!
        const length = p.slice(1).reduce((sum, q, k) => sum + Math.hypot(q[0] - p[k]![0], q[1] - p[k]![1]), 0)
        walk(length, (t) => {
          let q = p
          while (q.length > 1) q = q.slice(1).map((b, k): Point => [q[k]![0] + (b[0] - q[k]![0]) * t, q[k]![1] + (b[1] - q[k]![1]) * t])
          return q[0]!
        })
        break
      }
      case 'A': {
        // Round arcs only. Every emblem uses circles, never ellipses.
        const r0 = num(); num(); num()
        const large = num(), sweep = num(), tx = num() + ox, ty = num() + oy
        const dx = tx - x, dy = ty - y, chord = Math.hypot(dx, dy), r = Math.max(r0, chord / 2)
        const rise = Math.sqrt(Math.max(0, r * r - (chord * chord) / 4)) * (large === sweep ? -1 : 1)
        const cx = x + dx / 2 - (dy / chord) * rise, cy = y + dy / 2 + (dx / chord) * rise
        const from = Math.atan2(y - cy, x - cx)
        let turn = Math.atan2(ty - cy, tx - cx) - from
        if (sweep && turn < 0) turn += TAU
        if (!sweep && turn > 0) turn -= TAU
        walk(Math.abs(turn) * r, (t) => [cx + r * Math.cos(from + turn * t), cy + r * Math.sin(from + turn * t)])
        break
      }
      case 'Z': {
        line.closed = true
        const [a, b] = [line.points[0]!, line.points.at(-1)!]
        if (line.points.length > 2 && Math.hypot(a[0] - b[0], a[1] - b[1]) < 0.5) line.points.pop()
        ;[x, y] = a
        break
      }
      default: throw new Error('Unknown path command ' + command)
    }
  }
  return lines
}
// Steps from point to point take half the room of full addresses. Tenths are kept whole so nothing drifts.
const draw = (points: Point[], closed = true) => {
  let px = 0, py = 0, d = ''
  points.forEach(([x, y], i) => {
    const qx = Math.round(x * 10), qy = Math.round(y * 10), dx = (qx - px) / 10, dy = (qy - py) / 10
    d += (i ? (i > 1 && dx >= 0 ? ' ' : i > 1 ? '' : 'l') : 'M') + dx + (dy < 0 ? '' : ' ') + dy
    px = qx
    py = qy
  })
  return d + (closed ? 'z' : '')
}
/** The direction out of each point, long enough that corners stay sharp after a move. */
function normals({ points, closed }: Line): Point[] {
  const edge = points.map((p, i): Point => {
    const q = points[(i + 1) % points.length]!, size = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1
    return [(q[1] - p[1]) / size, (p[0] - q[0]) / size]
  })
  return points.map((_, i) => {
    const before = i || closed ? edge[(i - 1 + points.length) % points.length]! : edge[0]!
    const after = i < points.length - 1 || closed ? edge[i]! : edge[i - 1]!
    const sx = before[0] + after[0], sy = before[1] + after[1], size = Math.hypot(sx, sy) || 1
    const stretch = Math.min(2.2, 1 / Math.max(0.3, size / 2))
    return [(sx / size) * stretch, (sy / size) * stretch]
  })
}
const shift = (line: Line, by: number): Line => {
  const out = normals(line)
  return { ...line, points: line.points.map(([x, y], i): Point => [x + out[i]![0] * by, y + out[i]![1] * by]) }
}

/** Collects faces by tone, so hundreds of them become a few dozen shapes. */
class Faces {
  private tones: string[] = []
  private steps: number
  private metal: Ramp
  private coarse: boolean
  constructor(metal: Ramp, coarse = false) {
    this.metal = metal
    this.coarse = coarse
    this.steps = coarse ? 12 : 22
  }
  add(points: Point[], tone: number) {
    const at = Math.round(Math.min(1, Math.max(0, tone)) * this.steps)
    this.tones[at] = (this.tones[at] || '') + draw(points)
  }
  /** The strip between two outlines. It leans outward when `out` is 1 and inward when it is -1. */
  band(a: Line, b: Line, out: number, nz = 0.5) {
    const count = a.points.length
    for (let i = 0; i < (a.closed ? count : count - 1); i++) {
      const j = (i + 1) % count, p = a.points[i]!, q = a.points[j]!, size = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1
      this.add([p, q, b.points[j]!, b.points[i]!], shade(((q[1] - p[1]) / size) * out, ((p[0] - q[0]) / size) * out, nz))
    }
  }
  /** A line with a raised ridge, like a letter cut into a coin. */
  ridge(line: Line, width: number, nz = 0.55) {
    if (line.points.length < 2) return
    let middle = line
    if (!line.closed) {
      // Chiselled ends, a little longer than the line.
      const p = line.points, tip = (a: Point, b: Point): Point => {
        const size = Math.hypot(a[0] - b[0], a[1] - b[1]) || 1
        return [a[0] + ((a[0] - b[0]) / size) * width * 0.5, a[1] + ((a[1] - b[1]) / size) * width * 0.5]
      }
      middle = { closed: false, points: [tip(p[0]!, p[1]!), ...p, tip(p.at(-1)!, p.at(-2)!)] }
    }
    const half = width / 2
    const side = (by: number) => {
      const moved = shift(middle, by)
      if (!line.closed) { moved.points[0] = middle.points[0]!; moved.points[moved.points.length - 1] = middle.points.at(-1)! }
      return moved
    }
    this.band(middle, side(half), 1, nz)
    this.band(middle, side(-half), -1, nz)
  }
  /** One long blade with a ridge down the middle, pointing away from the centre. */
  blade(angle: number, from: number, to: number, wide: number, cx = 100, cy = 100, belly = 0) {
    const ux = Math.cos(angle), uy = Math.sin(angle)
    const at = (r: number, side: number): Point => [cx + ux * r - uy * side, cy + uy * r + ux * side]
    const hip = from + (to - from) * belly
    for (const side of [-1, 1]) this.add([at(from, 0), at(hip, side * wide), at(to, 0)], shade(-uy * side, ux * side, 0.45))
  }
  /** A blade with round shoulders, like one leaf of an open lotus. */
  petal(angle: number, from: number, to: number, wide: number, cx = 100, cy = 100) {
    const ux = Math.cos(angle), uy = Math.sin(angle), long = to - from
    const at = (t: number, side: number): Point => [cx + ux * (from + long * t) - uy * side, cy + uy * (from + long * t) + ux * side]
    const shape: Point[] = this.coarse ? [[0, 0.7], [0.55, 1], [0.85, 0.5], [1, 0]] : [[0, 0.5], [0.3, 0.95], [0.5, 1], [0.7, 0.8], [0.87, 0.42], [1, 0]]
    for (const side of [-1, 1]) for (let i = 1; i < shape.length; i++) {
      const [t, w] = shape[i]!, [t0, w0] = shape[i - 1]!, lean = ((w0 - w) * wide) / ((t - t0) * long)
      this.add([at(t0, 0), at(t0, side * w0 * wide), at(t, side * w * wide), at(t, 0)], shade(-uy * side + ux * lean, ux * side + uy * lean, 0.5))
    }
  }
  svg() {
    // The hairline of its own colour hides the seams between neighbours.
    return '<g stroke-width=".4">' + this.tones.map((d, i) => {
      const c = tint(this.metal, i / this.steps)
      return `<path d="${d}" fill="${c}" stroke="${c}"/>`
    }).join('') + '</g>'
  }
}

// A round shield, a cut plate, and a crowned sunburst.
const OUTLINES = [
  'M100 14Q134 33 174 31V92Q174 152 100 192Q26 152 26 92V31Q66 33 100 14Z',
  'M100 12L122 27 166 31 178 56 171 92 177 128 138 162 100 194 62 162 23 128 29 92 22 56 34 31 78 27Z',
  'M100 18Q114 41 152 31L174 58Q163 78 168 104Q160 152 100 192Q40 152 32 104Q37 78 26 58L48 31Q86 41 100 18Z',
]
const WIDTHS = [13, 14, 14]

/** A cut stone: eight bright sides around a flat top. An empty setting shows when it is not lit yet. */
function stone(x: number, y: number, r: number, color: string, metal: Ramp, lit: boolean) {
  const ring = (size: number, turn = 0) => Array.from({ length: 8 }, (_, i): Point => [x + size * Math.cos(((i + turn) * TAU) / 8 + TAU / 16), y + size * Math.sin(((i + turn) * TAU) / 8 + TAU / 16)])
  const bezel = new Faces(metal), line = (size: number): Line => ({ points: ring(size), closed: true })
  bezel.band(line(r + 1.9), line(r), 1)
  if (!lit) return bezel.svg() + `<path d="${draw(ring(r))}" fill="${mix(metal[0]!, '#05070c', 0.5)}"/>`
  const cut = new Faces([mix(color, '#04060f', 0.75), mix(color, '#04060f', 0.4), color, mix(color, '#ffffff', 0.3), mix(color, '#ffffff', 0.75)])
  cut.band(line(r), line(r * 0.5), 1, 0.35)
  return bezel.svg() + cut.svg() + `<path d="${draw(ring(r * 0.5))}" fill="${mix(color, '#ffffff', 0.15)}"/><circle cx="${n1(x - r * 0.3)}" cy="${n1(y - r * 0.38)}" r="${n1(r * 0.2)}" fill="#fff"/>`
}
/** Seven places around the foot of the rim, left to right. */
function settings(rim: Line, gap: number): Point[] {
  const p = rim.points, foot = p.reduce((best, q, i) => (q[1] > p[best]![1] ? i : best), 0)
  const walk = (way: number, far: number): Point => {
    let i = foot, left = far
    for (;;) {
      const a = p[i]!, b = p[(i + way + p.length) % p.length]!, size = Math.hypot(a[0] - b[0], a[1] - b[1])
      if (size >= left) return [a[0] + ((b[0] - a[0]) * left) / size, a[1] + ((b[1] - a[1]) * left) / size]
      left -= size
      i = (i + way + p.length) % p.length
    }
  }
  // The outlines run clockwise, so stepping forward from the foot climbs the left side.
  return [3, 2, 1, 0, -1, -2, -3].map((k) => walk(k < 0 ? -1 : 1, Math.abs(k) * gap))
}
/** Fine engraved lines, as on a banknote. Each tier has its own pattern. */
function engraving(tier: Tier) {
  if (tier === 0) return Array.from({ length: 48 }, (_, i) => `M${n1(100 + 46 * Math.cos((i * TAU) / 48))} ${n1(96 + 46 * Math.sin((i * TAU) / 48))}L${n1(100 + 110 * Math.cos((i * TAU) / 48))} ${n1(96 + 110 * Math.sin((i * TAU) / 48))}`).join('')
  const rings = tier === 1 ? [30, 38, 46, 54, 62, 70, 78] : [34, 44, 54, 64, 74], lobes = tier === 1 ? 8 : 12
  return rings.flatMap((r, k) => (tier === 1 ? [k % 2 ? 1 : -1] : [1, -1]).map((way) => draw(Array.from({ length: 72 }, (_, i): Point => {
    const a = (i * TAU) / 72, size = r * (1 + 0.07 * way * Math.cos(a * lobes))
    return [100 + size * Math.cos(a), 96 + size * Math.sin(a)]
  })))).join('')
}
const glow = (id: string, stops: [number, string, number?][], extra = '') =>
  `<radialGradient id="${id}" ${extra}>${stops.map(([at, c, o]) => `<stop offset="${at}" stop-color="${c}"${o === undefined ? '' : ` stop-opacity="${o}"`}/>`).join('')}</radialGradient>`

function relief(d: string, width: number, metal: Ramp, enamel: string, step: number, place = '', solidity = 0.5) {
  const lines = flatten(d, step), faces = new Faces(metal, step > 5)
  // A dot in an emblem is a line with no length.
  for (const line of lines) {
    const [a, b] = line.points
    if (line.points.length === 2 && Math.hypot(a![0] - b![0], a![1] - b![1]) < 1)
      faces.ridge({ closed: true, points: Array.from({ length: 6 }, (_, i): Point => [a![0] + 1.6 * Math.cos((i * TAU) / 6), a![1] + 1.6 * Math.sin((i * TAU) / 6)]) }, 3.2)
    else faces.ridge(line, width)
  }
  const all = lines.map((l) => draw(l.points, l.closed)).join(''), solid = lines.filter((l) => l.closed).map((l) => draw(l.points)).join('')
  const line = 'fill="none" stroke-linejoin="round" stroke-linecap="round"'
  return `<g${place && ` transform="${place}"`}>${solid && `<path d="${solid}" fill="${mix(enamel, metal[3]!, solidity === 1 ? 0.15 : 0.55)}" fill-opacity="${solidity}" fill-rule="evenodd"/>`}
    <path d="${all}" transform="translate(1.5 4)" ${line} stroke="#02040a" stroke-opacity=".4" stroke-width="${width + 2}"/>
    <path d="${all}" ${line} stroke="${mix(metal[0]!, '#02040a', 0.4)}" stroke-width="${width + 1.8}"/>${faces.svg()}</g>`
}
function laurel(metal: Ramp) {
  const leaves = new Faces(metal)
  for (const side of [-1, 1]) {
    const at = (t: number): Point => [100 + 109 * Math.cos(Math.PI / 2 + side * t), 98 + 109 * Math.sin(Math.PI / 2 + side * t)]
    leaves.ridge({ closed: false, points: Array.from({ length: 14 }, (_, i) => at(0.12 + i * 0.13)) }, 2)
    // Leaves take turns on either side of the stem, smaller toward the tip.
    for (let i = 0; i < 15; i++) {
      const t = 0.16 + i * 0.118, [x, y] = at(t)
      leaves.petal(Math.PI / 2 + side * (t + Math.PI / 2 + (i % 2 ? 0.55 : -0.55)), 0, 24 - i * 0.55, 5.4 - i * 0.1, x, y)
    }
  }
  return `<g class="laurel">${leaves.svg()}</g>`
}
function crowned(level: number, metal: Ramp, lift = 0) {
  let out = ''
  if (level > 2) {
    const rays = new Faces(metal)
    for (let i = 0; i < 60; i++) rays.blade((i * TAU) / 60, 119, i % 5 ? 125 : 131, i % 5 ? 1 : 2.2, 100, 98, 0.3)
    out += `<g class="halo"><circle cx="100" cy="98" r="118" fill="none" stroke="${metal[3]}" stroke-width="1.6"/>${rays.svg()}</g>`
  }
  if (level > 0) out += laurel(metal)
  if (level > 1) {
    const base = new Faces(metal)
    base.ridge(flatten('M76 3Q100-5 124 3')[0]!, 5)
    for (const [x, h] of [[78, 13], [100, 20], [122, 13]] as const) base.blade(-Math.PI / 2, 0, h, 7, x, x === 100 ? -1 : 2, 0.25)
    out += `<g class="jewels" transform="translate(0 ${-lift})">${base.svg()}${stone(78, -12, 3.6, '#8fe3ff', metal, true)}${stone(100, -22, 5, '#ff9fd8', metal, true)}${stone(122, -12, 3.6, '#8fe3ff', metal, true)}</g>`
  }
  return out
}
const wrap = (body: string, level: number, small?: boolean) =>
  `<svg xmlns="http://www.w3.org/2000/svg" width="${small ? 300 : 900}" height="${small ? 300 : 900}" viewBox="${level ? '-34 -36 268 268' : '-6 -6 212 212'}">${body}</svg>`

export function medal({ tier, emblem, metal: own, enamel, gems = 0, level = 0, iron = false, small = false }: Medal): string {
  const metal = iron ? IRON : ramp(tier, own), step = small ? 9 : 4
  const color = iron ? '#1a2230' : enamel, full = gems >= 7
  const outline = flatten(OUTLINES[tier]!, step)[0]!, wide = WIDTHS[tier]!
  const inset = (by: number) => shift(outline, -by)
  const back = new Faces(metal, small), front = new Faces(metal, small), rim = new Faces(metal, small)
  // Silver opens a fan of leaves on each side.
  if (tier === 1) for (const side of [0, Math.PI]) for (const k of [2, -2, 1, -1, 0]) back.petal(side + k * 0.29, 30, 106 - Math.abs(k) * 2, 17, 100, 100)
  if (tier === 2) {
    // Two rows of lotus leaves open behind the shield.
    for (let i = 0; i < 16; i++) back.petal(((i + 0.5) * TAU) / 16 - Math.PI / 2, 50, 101, 15, 100, 98)
    for (let i = 0; i < 16; i++) front.petal((i * TAU) / 16 - Math.PI / 2, 50, 92, 15, 100, 98)
  }
  // Out of the plate, over a polished edge, and down into the glass.
  rim.band(outline, inset(3.5), 1)
  rim.band(inset(wide - 4), inset(wide), -1)
  const field = inset(wide), inner = draw(field.points)
  const beads = small || tier === 0 ? '' : (() => {
    const row = shift(outline, -(wide + 3.5)).points.flatMap((p, i, all) => {
      const q = all[(i + 1) % all.length]!, count = Math.max(1, Math.round(Math.hypot(q[0] - p[0], q[1] - p[1]) / 4.4))
      return Array.from({ length: count }, (_, k): Point => [p[0] + ((q[0] - p[0]) * k) / count, p[1] + ((q[1] - p[1]) * k) / count])
    })
    const dots = row.map(([x, y]) => `M${n1(x)} ${n1(y)}h.01`).join('')
    return `<g fill="none" stroke-linecap="round"><path d="${dots}" stroke="${metal[1]}" stroke-width="3.4"/><path d="${dots}" transform="translate(-.5 -.6)" stroke="${metal[3]}" stroke-width="1.7"/></g>`
  })()
  const places = settings(inset(wide / 2 - 0.3), tier === 0 ? 20 : 21)
  const jewel = iron ? '#31405a' : ['#ff5a1f', '#16a8ff', '#e8329a'][tier]!
  const crest = full ? stone(100, tier === 2 ? 27 : 24, 8, jewel, metal, !iron) : ''
  return wrap(`<defs>
    <linearGradient id="land" x1="0" y1="0" x2="1" y2="1">${[0.95, 0.55, 0.8, 0.3, 0.62, 0.22].map((t, i) => `<stop offset="${i / 5}" stop-color="${tint(metal, t)}"/>`).join('')}</linearGradient>
    ${glow('glass', [[0, mix(color, '#ffffff', iron ? 0.06 : 0.3)], [0.45, color], [1, mix(color, '#03050c', 0.72)]], 'cx=".42" cy=".34" r=".78"')}
    <linearGradient id="shine" x1="0" y1="0" x2=".5" y2="1"><stop stop-color="#fff" stop-opacity="${iron ? 0.07 : 0.34}"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient>
    <clipPath id="field"><path d="${inner}"/></clipPath></defs>
    ${level ? crowned(level, metal, tier === 2 ? 6 : -4) : ''}${back.svg()}${front.svg()}
    <path d="${draw(outline.points)}" transform="translate(0 2)" fill="${mix(metal[0]!, '#02040a', 0.3)}"/>
    <path d="${draw(inset(2).points)}" fill="url(#land)"/>${rim.svg()}
    <path d="${inner}" fill="url(#glass)"/>
    <g clip-path="url(#field)">${small ? '' : `<path d="${engraving(tier)}" fill="none" stroke="${iron ? '#5a677c' : mix(enamel, '#ffffff', 0.55)}" stroke-opacity=".3" stroke-width=".7"/>`}
    <g fill="none" stroke="#02040a" stroke-opacity=".2"><path d="${inner}" stroke-width="18"/><path d="${inner}" stroke-width="10"/><path d="${inner}" stroke-width="4"/></g>
    <path d="M10 10H190V62Q120 62 78 104Q50 130 10 130Z" fill="url(#shine)"/></g>${beads}
    ${relief(emblem, tier === 2 ? 6.8 : 6.2, metal, color, small ? 7 : 3, tier === 2 ? 'translate(7 2) scale(.93)' : 'translate(-10 -13) scale(1.1)')}
    ${places.map(([x, y], i) => stone(x, y, i === 3 ? 6.4 : 5.2, jewel, metal, i < gems && !iron)).join('')}${crest}`, level, small)
}

// Half the width of a cup from its lip to its foot. Turned on a lathe, so the light runs down in stripes.
const TURNED: Point[][] = [
  [[40, 58], [44, 59], [48, 56], [70, 54], [92, 47], [110, 35], [122, 20], [130, 10], [136, 14], [140, 14], [146, 8], [158, 8], [164, 14], [170, 27], [174, 36], [178, 38], [188, 38]],
  [[46, 30], [50, 32], [54, 30], [62, 44], [78, 55], [96, 54], [112, 42], [124, 24], [132, 12], [138, 15], [142, 9], [158, 9], [166, 18], [172, 32], [176, 36], [188, 36]],
  [[52, 66], [56, 67], [60, 64], [76, 58], [92, 46], [106, 30], [116, 16], [122, 12], [128, 17], [134, 10], [156, 10], [164, 20], [172, 34], [176, 38], [188, 38]],
  [[40, 44], [44, 46], [48, 43], [66, 46], [86, 46], [104, 40], [116, 26], [124, 12], [130, 16], [135, 10], [154, 9], [162, 16], [168, 30], [172, 42], [177, 44], [188, 44]],
]
const FINIALS = ['M100 4L104 17 117 21 104 25 100 38 96 25 83 21 96 17Z', 'M104 8A15 15 0 1 0 115 30A13 13 0 0 1 104 8Z',
  'M100 4Q116 22 111 36Q107 46 100 46Q93 46 89 36Q86 24 100 4Z', 'M78 38L94 14 102 25 107 19 122 38Z']
const smooth = (rows: Point[], parts: number): Point[] => rows.flatMap((p, i) => {
  const q = rows[i + 1]
  if (!q) return [p]
  const a = rows[i - 1] ?? p, b = rows[i + 2] ?? q
  return Array.from({ length: parts }, (_, k): Point => {
    const t = k / parts, curve = 0.5 * (2 * p[1] + (q[1] - a[1]) * t + (2 * a[1] - 5 * p[1] + 4 * q[1] - b[1]) * t * t + (3 * p[1] - a[1] - 3 * q[1] + b[1]) * t * t * t)
    return [p[0] + (q[0] - p[0]) * t, curve]
  })
})
/** The cup for a whole path. `shape` picks one of four bodies. */
export function cup({ shape = 0, emblem, metal: own, enamel, level = 0, iron = false, small = false }: Omit<Medal, 'tier' | 'gems'> & { shape?: number }): string {
  const metal = iron ? IRON : ramp(2, own), at = ((shape % 4) + 4) % 4, turned = smooth(TURNED[at]!, small ? 2 : 4)
  const color = iron ? '#1a2230' : enamel
  let body = ''
  turned.slice(1).forEach(([y, r], i) => {
    const [y0, r0] = turned[i]!, lean = (r - r0) / Math.max(1, y - y0)
    // Faces that look up catch the sky. Faces that look down fall into shadow.
    const tone = Math.max(-0.5, Math.min(0.42, lean * 0.3))
    const d = `M${n1(100 - r0)} ${n1(y0)}H${n1(100 + r0)}L${n1(100 + r)} ${n1(y + 0.4)}H${n1(100 - r)}Z`
    body += `<path d="${d}" fill="url(#turned)"/>` + (Math.abs(tone) < 0.03 ? '' : `<path d="${d}" fill="${tone > 0 ? '#fff6d8' : '#1c0a02'}" fill-opacity="${n1(Math.abs(tone) * 10) === '0' ? 0.05 : (Math.abs(tone)).toFixed(2)}"/>`)
  })
  const [lip, wide] = turned[0]!
  const handles = new Faces(metal)
  if (at === 0) for (const d of ['M46 54Q10 46 14 78Q20 108 62 112', 'M154 54Q190 46 186 78Q180 108 138 112']) handles.ridge(flatten(d, 5)[0]!, 9)
  if (at === 1) for (const d of ['M56 66Q24 58 22 84Q24 112 58 108', 'M144 66Q176 58 178 84Q176 112 142 108']) handles.ridge(flatten(d, 5)[0]!, 7)
  if (at === 2) for (const d of ['M36 60Q14 60 18 78Q30 84 50 92', 'M164 60Q186 60 182 78Q170 84 150 92']) handles.ridge(flatten(d, 5)[0]!, 8)
  if (at === 3) for (const d of ['M56 50L28 42 24 72 58 98', 'M144 50L172 42 176 72 142 98']) handles.ridge(flatten(d, 5)[0]!, 8)
  const flutes = new Faces(metal)
  const waist = turned.find(([y]) => y >= 104)!
  for (let i = -3; i <= 3; i++) flutes.blade(Math.PI / 2 + i * 0.2, 0, 22, 4.5, 100 + i * waist[1] * 0.19, waist[0] - 4, 0.3)
  const ring: Line = { closed: true, points: Array.from({ length: small ? 24 : 48 }, (_, i): Point => [100 + 33 * Math.cos((i * TAU) / (small ? 24 : 48)), 78 + 33 * Math.sin((i * TAU) / (small ? 24 : 48))]) }
  const frame = new Faces(metal)
  frame.band(ring, shift(ring, -2.5), 1)
  frame.band(shift(ring, -2.5), shift(ring, -5), -1)
  const stars = Array.from({ length: 21 }, (_, i) => `M${n1(100 + 25 * Math.sin((i * TAU) / 21))} ${n1(78 - 25 * Math.cos((i * TAU) / 21))}h.01`).join('')
  const top = relief(FINIALS[at]!, 4, metal, iron ? color : ['#ffcf5e', '#a9bcff', '#ff8a2c', '#ffb59a'][at]!, 4, '', 1)
  const jewel = iron ? '#31405a' : '#e8329a'
  return wrap(`<defs>
    <linearGradient id="turned">${([[0, 0.12], [0.07, 0.5], [0.16, 0.95], [0.24, 0.62], [0.42, 0.3], [0.58, 0.44], [0.74, 0.78], [0.84, 0.4], [0.93, 0.08], [1, 0.42]] as const).map(([x, t]) => `<stop offset="${x}" stop-color="${tint(metal, t)}"/>`).join('')}</linearGradient>
    ${glow('glass', [[0, mix(color, '#ffffff', iron ? 0.06 : 0.3)], [0.5, color], [1, mix(color, '#03050c', 0.75)]], 'cx=".4" cy=".32" r=".8"')}</defs>
    ${level ? crowned(level, metal) : ''}${handles.svg()}${at === 3 || at === 0 ? '' : top}${body}${flutes.svg()}
    <ellipse cx="100" cy="${lip}" rx="${wide}" ry="5" fill="${mix(metal[0]!, '#02040a', 0.2)}" stroke="${metal[3]}" stroke-width="2"/>${at === 3 || at === 0 ? top : ''}
    <circle cx="100" cy="78" r="30" fill="url(#glass)"/>${frame.svg()}
    <path d="${stars}" fill="none" stroke="${iron ? '#46536a' : '#fff0bf'}" stroke-width="1.8" stroke-linecap="round"/>
    ${relief(emblem, 6.4, metal, color, small ? 8 : 4, 'translate(54 32) scale(.46)')}
    ${[-24, -12, 0, 12, 24].map((x) => stone(100 + x, 183, x ? 2.6 : 3.4, jewel, metal, !iron)).join('')}`, level, small)
}
/** Ready for an `img`. Only what a data address cannot hold is escaped, which keeps it short. */
export const picture = (svg: string) =>
  'data:image/svg+xml;charset=utf-8,' + svg.replace(/\n\s*/g, '').replace(/[%#<>?{}|^`"]/g, (c) => '%' + c.charCodeAt(0).toString(16).toUpperCase())
