let bead
function beadGlow(light) {
  if (bead?.light === light) return bead.canvas
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = 96
  const c = canvas.getContext('2d')
  const g = c.createRadialGradient(48, 48, 0, 48, 48, 48)
  g.addColorStop(0, light ? '#c45a12b0' : '#ffd796c0')
  g.addColorStop(0.4, light ? '#d9731f48' : '#ffb35a4d')
  g.addColorStop(1, light ? '#d9731f00' : '#ffa03c00')
  c.fillStyle = g
  c.fillRect(0, 0, 96, 96)
  bead = { light, canvas }
  return canvas
}
// The curve and the bead both follow fullness(), so the bead never leaves the line.
function paintTrace(canvas, plan, time, light, reduced, names) {
  const d = Math.min(2, devicePixelRatio),
    w = canvas.clientWidth,
    h = canvas.clientHeight
  if (!w || !h) return
  if (canvas.width !== Math.round(w * d) || canvas.height !== Math.round(h * d)) {
    canvas.width = Math.round(w * d)
    canvas.height = Math.round(h * d)
  }
  const c = canvas.getContext('2d')
  c.setTransform(d, 0, 0, d, 0, 0)
  c.clearRect(0, 0, w, h)
  const span = plan.phases[Math.min(plan.phases.length - 1, 3)].end
  const scale = w / Math.max(10, Math.min(36, span * 1.15))
  const now = position(plan, time)
  const origin = reduced ? Math.floor(time / span) * span : Math.max(0, time - (w * 0.42) / scale)
  const x = (t) => (t - origin) * scale + 12
  const top = Math.max(36, h * 0.12),
    base = h * 0.8
  const y = (level) => base + (top - base) * level
  const mark = x(time),
    accent = light ? '#97470d' : '#ffca7f',
    quiet = light ? '#334357' : '#d5dae0'
  const path = new Path2D()
  const begin = position(plan, origin)
  let last = begin
  for (let i = begin; i < plan.phases.length; i++) {
    const s = plan.phases[i],
      a = x(s.start),
      b = x(s.end)
    if (a > w) break
    last = i
    const y0 = y(fullness(s, s.start)),
      y1 = y(fullness(s, s.end))
    if (i === begin) path.moveTo(a, y0)
    path.bezierCurveTo(a + (b - a) / 3, y0, b - (b - a) / 3, y1, b, y1)
  }
  // Horizon lines at a full and an empty breath, with a tick and name for each phase.
  c.lineWidth = 1
  c.strokeStyle = quiet
  c.globalAlpha = 0.22
  c.beginPath()
  for (const line of [top, base]) {
    c.moveTo(0, line)
    c.lineTo(w, line)
  }
  c.stroke()
  c.font = '500 12px DM, sans-serif'
  c.textAlign = 'center'
  c.textBaseline = 'top'
  for (let i = begin; i <= last; i++) {
    const s = plan.phases[i],
      a = x(s.start),
      b = x(s.end),
      middle = (a + b) / 2,
      name = names[s.kind] || s.cue
    c.globalAlpha = 0.45
    c.beginPath()
    c.moveTo(a, base + 5)
    c.lineTo(a, base + 11)
    c.stroke()
    const half = c.measureText(name).width / 2
    if (b - a < half * 2 + 10 || middle - half < 4 || middle + half > w - 4) continue
    // A soft edge keeps the name readable over trees and water.
    c.globalAlpha = 0.8
    c.lineWidth = 5
    c.lineJoin = 'round'
    c.strokeStyle = light ? '#fbf5ea' : '#0b141f'
    c.strokeText(name, middle, base + 13)
    c.lineWidth = 1
    c.strokeStyle = quiet
    c.globalAlpha = 1
    c.fillStyle = i === now ? (light ? '#743a10' : accent) : quiet
    c.fillText(name, middle, base + 13)
  }
  c.globalAlpha = 1
  // What comes next is a softer, dashed line.
  const ahead = reduced ? x(plan.phases[now].start) : mark
  c.save()
  c.beginPath()
  c.rect(ahead, 0, w, h)
  c.clip()
  c.setLineDash([2, 7])
  c.lineCap = 'round'
  c.lineWidth = 2.5
  c.strokeStyle = light ? '#6b4a2f' : '#f3e3c8'
  c.stroke(path)
  c.restore()
  c.save()
  c.beginPath()
  c.rect(0, 0, reduced ? x(plan.phases[now].end) : mark, h)
  c.clip()
  c.lineWidth = 3.5
  c.lineJoin = 'round'
  c.strokeStyle = accent
  c.stroke(path)
  const area = c.createLinearGradient(0, top, 0, base)
  area.addColorStop(0, light ? '#d9731f70' : '#ffb35a66')
  area.addColorStop(0.45, light ? '#e9965238' : '#e0813a38')
  area.addColorStop(1, light ? '#f4c08a00' : '#8f4d2a00')
  path.lineTo(x(plan.phases[last].end), base)
  path.lineTo(x(plan.phases[begin].start), base)
  c.fillStyle = area
  c.fill(path)
  c.restore()
  if (reduced) return
  const level = fullness(plan.phases[now], time)
  const reach = 22 + 12 * level
  c.drawImage(beadGlow(light), mark - reach, y(level) - reach, reach * 2, reach * 2)
  c.lineWidth = 1.5
  c.strokeStyle = accent
  c.globalAlpha = 0.6
  c.beginPath()
  c.arc(mark, y(level), 11 + 5 * level, 0, 2 * Math.PI)
  c.stroke()
  c.globalAlpha = 1
  c.beginPath()
  c.arc(mark, y(level), 7, 0, 2 * Math.PI)
  c.fillStyle = accent
  c.fill()
  c.lineWidth = 2
  c.strokeStyle = light ? '#fff' : '#422c1a'
  c.stroke()
}
