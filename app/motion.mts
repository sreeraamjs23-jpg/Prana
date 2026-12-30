// How each character's orb is woven and how it moves. The rhythms echo the
// vibration patterns in Touch.java. Pure functions of one clock sample.
export interface Weave {
  /** Folds and depth of the two silk layers. */
  folds: [number, number]
  depth: [number, number]
  twist: number
  /** Degrees each layer turns over a full inhale. */
  turn: [number, number]
  /** How far the layers sit apart when the breath is out. */
  apart: number
  /** Extra swell of the ember, repeated this many times on the way up. */
  beats: number
}
const weaves = {
  none: { folds: [3, 5], depth: [14, 8], twist: 2.8, turn: [14, -9], apart: 0, beats: 1 },
  // Quick and light: many small folds that travel furthest.
  spark: { folds: [8, 5], depth: [10, 5], twist: 4.2, turn: [34, -22], apart: 0, beats: 4 },
  // Slow and heavy: three broad folds that barely turn.
  giant: { folds: [3, 2], depth: [21, 7], twist: 1.4, turn: [6, -4], apart: 0, beats: 2 },
  // Scattered layers that gather into one ring as the breath fills.
  alchemist: { folds: [5, 3], depth: [15, 11], twist: 5.2, turn: [24, 10], apart: 17, beats: 3 },
  // Two layers that beat as a pair.
  sentinel: { folds: [6, 3], depth: [11, 9], twist: 2, turn: [12, 12], apart: 0, beats: 2 },
  // Even and mirrored: the layers turn equally in opposite directions.
  architect: { folds: [6, 12], depth: [15, 3], twist: 3.14, turn: [30, -30], apart: 0, beats: 3 },
  // One long wave: near-circular rings that open without turning.
  vessel: { folds: [2, 4], depth: [6, 2.5], twist: 1.2, turn: [0, 0], apart: 0, beats: 1 },
} satisfies Record<string, Weave>

export function weave(character?: string | null): Weave {
  return character && Object.prototype.hasOwnProperty.call(weaves, character)
    ? weaves[character as keyof typeof weaves]
    : weaves.none
}

/** Level 0 is an empty breath and 1 a full one. Direction only matters between the turns. */
export function motion(w: Weave, level: number, out: boolean) {
  const flex = level * (1 - level)
  const lead = level + flex * (out ? -0.35 : 0.35)
  return {
    scale: 0.73 + 0.34 * level,
    inner: 0.73 + 0.34 * lead,
    turn: [w.turn[0] * level, w.turn[1] * lead] as [number, number],
    apart: w.apart * (1 - level) ** 2,
    ember: 0.62 + 0.3 * level + 0.32 * flex * Math.sin(Math.PI * w.beats * level) ** 2,
    silk: 0.72 + 0.28 * lead,
  }
}
