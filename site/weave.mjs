// Light filaments on the homepage. Draw once at rest, with no idle animation loop.
export function weave() {
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = 1140
  const c = canvas.getContext('2d')
  if (!c) return
  const pi = Math.PI,
    turn = pi * 2
  c.setTransform(2, 0, 0, 2, 570, 570)
  const glow = (x, y, r, alpha, color = '255,156,50') => {
    const gradient = c.createRadialGradient(x, y, 0, x, y, r)
    for (const [position, amount] of [
      [0, 1],
      [0.1, 0.62],
      [0.32, 0.25],
      [0.68, 0.045],
      [1, 0],
    ])
      gradient.addColorStop(position, 'rgba(' + color + ',' + alpha * amount + ')')
    c.fillStyle = gradient
    c.fillRect(x - r, y - r, r * 2, r * 2)
  }
  const fill = c.createRadialGradient(0, 0, 0, 0, 0, 250)
  for (const [x, color] of [
    [0, '#12192ae8'],
    [0.34, '#382533dd'],
    [0.56, '#9f4a235c'],
    [0.78, '#d4671824'],
    [1, '#ffb05900'],
  ])
    fill.addColorStop(x, color)
  c.fillStyle = fill
  c.fillRect(-250, -250, 500, 500)
  c.globalCompositeOperation = 'lighter'
  for (const radius of [223, 240, 263]) {
    c.beginPath()
    c.arc(0, 0, radius, 0, turn)
    c.strokeStyle = radius === 240 ? '#ffd8a15a' : '#ffd8a121'
    c.lineWidth = 0.75
    c.stroke()
  }
  for (let i = 0; i < 120; i++) {
    const a = (i * turn) / 120,
      r = i % 10 ? 236 : 231
    c.strokeStyle = '#ffda9d57'
    c.lineWidth = 0.9
    c.beginPath()
    c.moveTo(r * Math.cos(a), r * Math.sin(a))
    c.lineTo(239 * Math.cos(a), 239 * Math.sin(a))
    c.stroke()
  }
  const star = (a, r, size) => {
    let x = r * Math.cos(a),
      y = r * Math.sin(a)
    glow(x, y, 21, 0.6)
    c.beginPath()
    c.fillStyle = '#ffe3ae'
    for (let i = 0; i < 4; i++) {
      let t = (i * pi) / 2
      c.lineTo(x + Math.cos(t) * size, y + Math.sin(t) * size)
      c.quadraticCurveTo(x, y, x - Math.sin(t) * size, y + Math.cos(t) * size)
    }
    c.fill()
  }
  for (let i = 0; i < 8; i++) star((i * turn) / 8, 240, i % 2 ? 4 : 9)
  let seed = 13
  const rand = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296
  for (let i = 0; i < 120; i++) {
    const a = (turn * i) / 120,
      r = 144 + 24 * Math.sin(5 * a)
    glow(Math.cos(a) * r, Math.sin(a) * r, 96, 0.059, '255,105,19')
  }
  for (let layer = 0; layer < 3; layer++)
    for (let j = 0; j <= 86; j++) {
      const f = j / 86,
        t = f * 2 - 1
      c.beginPath()
      for (let i = 0; i <= 420; i++) {
        const a = (turn * i) / 420
        const w = a + 0.42 * t + layer * 0.64
        const r =
          145 +
          34 * t +
          (30 - 7 * layer) * Math.cos(5 * w + 0.54 * Math.sin(2 * w) + layer) +
          12 * Math.cos(3 * a - 2 * t + layer * 1.4) +
          5 * Math.sin(7 * a + layer)
        const angle = a + 0.085 * Math.sin(5 * w + layer)
        const x = Math.cos(angle) * r,
          y = Math.sin(angle) * r
        if (i === 0) c.moveTo(x, y)
        else c.lineTo(x, y)
      }
      const bright = j % 17 === 0
      c.lineWidth = bright ? 1.14 : 0.58
      c.strokeStyle =
        (layer === 1 ? 'rgba(255,115,44,' : 'rgba(255,179,82,') +
        (bright ? 0.44 : 0.085 + rand() * 0.13) +
        ')'
      c.stroke()
    }
  for (let i = 0; i < 1750; i++) {
    const a = rand() * turn,
      r = 60 + rand() * 208
    const x = Math.cos(a) * r,
      y = Math.sin(a) * r
    c.beginPath()
    c.fillStyle = 'rgba(255,186,97,' + rand() * 0.88 + ')'
    c.arc(x, y, 0.2 + 1.05 * rand() ** 5, 0, turn)
    c.fill()
    if (i % 79 === 0) glow(x, y, 11, 0.35)
  }
  for (let i = 0; i < 5; i++) star((turn * (i + 0.27)) / 5, 170 + 24 * Math.sin(i), 4)
  function encode(side) {
    const copy = document.createElement('canvas')
    copy.width = copy.height = side
    const ink = copy.getContext('2d')
    ink.imageSmoothingQuality = 'high'
    ink.drawImage(canvas, 0, 0, side, side)
    // Keep the filament colours while compressing the WebP transparency plane.
    const frame = ink.getImageData(0, 0, side, side)
    for (let i = 3; i < frame.data.length; i += 4) {
      const x = ((i >>> 2) % side) - side / 2,
        y = Math.floor((i >>> 2) / side) - side / 2
      if (x * x + y * y > 0.021 * side * side) frame.data[i] = 17 * Math.round(frame.data[i] / 17)
    }
    ink.putImageData(frame, 0, 0)
    return copy.toDataURL('image/webp', 0.87).split(',')[1]
  }
  return [encode(1080), encode(680)]
}
