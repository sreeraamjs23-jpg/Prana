// Draw the fine contours only on setup. Breathing uses a single composited layer.
function paintOrb(canvas, light, compact) {
  const c = canvas.getContext('2d')
  const size = compact ? 640 : 1320
  canvas.width = canvas.height = size
  c.setTransform(size / 520, 0, 0, size / 520, size / 2, size / 2)
  const tau = Math.PI * 2
  let seed = 607
  const rand = () => (seed = Math.imul(seed, 16807) >>> 0) / 4294967296
  function glow(x, y, r, stops) {
    const g = c.createRadialGradient(x, y, 0, x, y, r)
    stops.forEach(([t, v]) => g.addColorStop(t, v))
    c.fillStyle = g
    c.fillRect(x - r, y - r, r * 2, r * 2)
  }
  glow(
    0,
    0,
    252,
    light
      ? [
          [0, '#ffe4b5'],
          [0.58, '#ffcd7980'],
          [1, '#fa922100'],
        ]
      : [
          [0, '#3a261c'],
          [0.28, '#472d1fee'],
          [0.48, '#aa571795'],
          [0.62, '#eb85222e'],
          [0.78, '#ffb85d0c'],
          [1, '#ffa02200'],
        ],
  )
  glow(
    0,
    0,
    167,
    light
      ? [
          [0, '#fff5db'],
          [0.66, '#ffc779'],
          [1, '#da862300'],
        ]
      : [
          [0, '#472918'],
          [0.47, '#603517'],
          [0.64, '#a6591e'],
          [0.78, '#ee912860'],
          [1, '#df802600'],
        ],
  )
  c.globalCompositeOperation = light ? 'source-over' : 'lighter'
  for (let i = 0; i < 6; i++) {
    const a = (i * tau) / 6 + 0.8
    glow(124 * Math.cos(a), 124 * Math.sin(a), 60, [
      [0, '#ff861d35'],
      [1, '#ff800000'],
    ])
  }
  // Offset closed curves weave bright edges where adjacent strands converge.
  for (let band = 0; band < 3; band++) {
    const count = [72, 62, 42][band]
    for (let j = 0; j < count; j++) {
      const f = j / (count - 1),
        offset = band * 2.19,
        phi = f * 2.8 + offset
      c.beginPath()
      for (let k = 0; k <= 360; k++) {
        const a = (k * tau) / 360
        const radius =
          97 +
          f * 52 +
          14 * Math.sin(3 * a + phi) +
          7 * Math.cos(5 * a - phi + offset) +
          6 * Math.sin(2 * a - 3 * phi) +
          4 * Math.sin(6 * a + f * 7)
        const x = radius * Math.cos(a),
          y = radius * Math.sin(a)
        if (k === 0) c.moveTo(x, y)
        else c.lineTo(x, y)
      }
      c.closePath()
      c.lineWidth = j % 11 === 0 ? 0.95 : 0.42
      const strength = (0.24 + 0.7 * Math.pow(Math.sin(f * Math.PI), 2)) * (j % 11 === 0 ? 0.83 : 0.49)
      c.strokeStyle =
        'rgba(' +
        (light ? '174,79,5' : band === 0 ? '255,181,83' : band === 1 ? '255,130,46' : '255,202,116') +
        ',' +
        strength +
        ')'
      c.stroke()
    }
  }
  for (let i = 0; i < 2200; i++) {
    const a = rand() * tau,
      r = 74 + rand() * 110 + (rand() - 0.5) * 46
    const x = r * Math.cos(a),
      y = r * Math.sin(a),
      size = rand() ** 4 * 0.95 + 0.12
    c.fillStyle = 'rgba(' + (light ? '165,82,10' : '255,184,84') + ',' + rand() * 0.85 + ')'
    c.beginPath()
    c.arc(x, y, size, 0, tau)
    c.fill()
    if (size > 1)
      glow(x, y, 3.6, [
        [0, '#ffa4318a'],
        [1, '#ffa43100'],
      ])
  }
}
function paintTrace(canvas, plan, time, light, reduced) {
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
  const origin = reduced ? Math.floor(time / span) * span : Math.max(0, time - (w * 0.42) / scale)
  const x = (t) => (t - origin) * scale + 12
  const y = (level) => h * (0.84 - 0.73 * level)
  const mark = x(time),
    accent = light ? '#97470d' : '#ffca7f'
  const path = new Path2D()
  const begin = position(plan, origin)
  for (let i = begin; i < plan.phases.length; i++) {
    const s = plan.phases[i],
      a = x(s.start),
      b = x(s.end)
    if (a > w) break
    const y0 = y(fullness(s, s.start)),
      y1 = y(fullness(s, s.end))
    if (i === begin) path.moveTo(a, y0)
    path.bezierCurveTo(a + (b - a) / 3, y0, b - (b - a) / 3, y1, b, y1)
  }
  c.strokeStyle = light ? '#5642316e' : '#fff4de66'
  c.lineWidth = 2
  c.stroke(path)
  if (reduced) return
  c.save()
  c.beginPath()
  c.rect(0, 0, mark, h)
  c.clip()
  c.lineWidth = 3.5
  c.strokeStyle = accent
  c.stroke(path)
  const grad = c.createLinearGradient(0, 0, 0, h)
  grad.addColorStop(0, accent + '66')
  grad.addColorStop(1, accent + '00')
  path.lineTo(x(plan.duration), h)
  path.lineTo(x(plan.phases[begin].start), h)
  c.fillStyle = grad
  c.fill(path)
  c.restore()
  const level = fullness(plan.phases[position(plan, time)], time)
  c.beginPath()
  c.arc(mark, y(level), 7, 0, 2 * Math.PI)
  c.fillStyle = accent
  c.fill()
  c.strokeStyle = light ? '#fff' : '#422c1a'
  c.stroke()
}
