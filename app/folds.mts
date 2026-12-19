// In the 400-unit dial, fullness is already eased by the player's breath clock.
// Flex vanishes at both turns. The edge follows on inhale and leads on exhale.
export function pose(fullness: number, exhaling: boolean) {
  const flex = fullness * (1 - fullness)
  const opening = fullness + flex * (exhaling ? 0.38 : 0.83)
  const rim = fullness - flex * (exhaling ? 0.85 : 0.38)
  return {
    inner: 77 + 44 * opening,
    outer: 136 + 40 * rim,
    gap: 0.18 + 0.64 * opening,
    curl: 1 - opening,
    light: fullness + 0.4 * flex,
  }
}

// Two families of continuous silk contours. Across a band, neighbouring
// strands crest at different angles so the edges cross and separate.
export function radius(p: ReturnType<typeof pose>, a: number, s: number, layer: number) {
  const turn = 6 * a + 0.65 * Math.sin(2 * a + 0.4) + 0.33 * Math.cos(3 * a)
  const spread = (1 - p.gap) * 3.5 + 2.6
  const phase = layer ? turn + 2.3 - s * spread : turn - 1.55 + s * spread
  const fold = Math.cos(phase + 0.46 * p.curl * Math.sin(phase))
  const ripple = Math.sin(3 * a + 4 * s + layer * 2.5) + 0.55 * Math.cos(5 * a - 5 * s)
  const depth = 0.135 + 0.105 * p.curl
  const across = layer ? 0.13 + 0.72 * s : s
  return p.inner + (p.outer - p.inner) * (depth * (1 + fold) + (1 - 2 * depth) * across) + 3 * ripple
}
