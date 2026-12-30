export const characters = [
  {
    id: 'spark',
    name: 'Agni',
    title: 'The Night Fire',
    meaning: 'fire',
    practice: 'Lunar Brake',
    counts: [3, 6],
    // Holds appear only when a person asks for the deeper version.
    deeper: [3, 2, 6, 0],
    // The second and third cycle. Later cycles keep the third.
    later: [{ counts: [3.5, 7], deeper: [3, 3, 6, 0] }, { counts: [4, 8], deeper: [4, 4, 8, 0] }],
    color: '#80cfff',
    line: 'So many ideas. Come, put one down.',
    weeks: ['Drop the day', 'Let the glow soften', 'Try the moon breath'],
  },
  {
    id: 'giant',
    name: 'Sūrya',
    title: 'The Dawn',
    meaning: 'the sun',
    practice: 'Morning Light',
    counts: [4, 4],
    deeper: [4, 2, 4, 0],
    later: [{ counts: [4.5, 4.5], deeper: [4, 3, 4, 0] }, { counts: [5, 5], deeper: [5, 4, 5, 0] }],
    color: '#ffb15d',
    line: 'One small beginning, and your whole day lifts.',
    weeks: ['Sit tall', 'Find an even pace', 'Rise on your own'],
  },
  {
    id: 'alchemist',
    name: 'Ekāgra',
    title: 'The Weaver',
    meaning: 'one-pointed',
    practice: 'One Thread',
    counts: [4.5, 4.5],
    deeper: [4, 4, 4, 4],
    later: [{ counts: [5, 5], deeper: [5, 5, 5, 5] }, { counts: [5.5, 5.5], deeper: [6, 6, 6, 6] }],
    color: '#c2a1ff',
    line: 'Many threads pull at you. Hold just one.',
    weeks: ['Follow one light', 'Keep one thread', 'Weave side to side'],
  },
  {
    id: 'sentinel',
    name: 'Śānti',
    title: 'The Bell',
    meaning: 'peace',
    practice: 'Gentle Resonance',
    counts: [4, 6],
    deeper: [3, 3, 6, 0],
    later: [{ counts: [4.5, 6.5], deeper: [4, 4, 8, 0] }, { counts: [5, 7.5], deeper: [4, 5, 8, 0] }],
    color: '#ffa4b6',
    line: 'You carry so much for others. Rest it here.',
    weeks: ['Set it all down', 'Explore a hum', 'Rest in quiet'],
  },
  {
    id: 'architect',
    name: 'Dhairya',
    title: 'The Pillar',
    meaning: 'steadiness',
    practice: 'Steady Arc',
    counts: [5.5, 5.5],
    deeper: [4, 4, 4, 0],
    later: [{ counts: [6, 6], deeper: [5, 5, 5, 0] }, { counts: [6.5, 6.5], deeper: [6, 6, 6, 0] }],
    color: '#f5cd84',
    line: 'You hold everything up. Let something hold you.',
    weeks: ['Feel held', 'Need less help', 'Breathe freely'],
  },
  {
    id: 'vessel',
    name: 'Ojas',
    title: 'The Vessel',
    meaning: 'vitality',
    practice: 'Daily Rhythm',
    counts: [5, 7],
    deeper: [4, 7, 8, 0],
    later: [{ counts: [5.5, 7.5], deeper: [4, 7, 8, 0] }, { counts: [6, 8], deeper: [4, 7, 8, 0] }],
    color: '#6fe2bd',
    line: 'You love the small rituals that make a day.',
    weeks: ['Settle like water', 'Make it a ritual', 'Drift at dusk'],
  },
] as const
type Rhythm = { counts: readonly [number, number]; deeper: readonly number[] }
export function rhythmIn(c: (typeof characters)[number], cycle: number): Rhythm {
  return cycle > 1 ? c.later[Math.min(cycle, 3) - 2]! : c
}
export const moments = ['tea', 'desk', 'sleep']

// How someone feels decides between the open wishes. A clear one, such as sleep or focus, stands.
const leaning: Record<number, number[]> = { 3: [3, 5, 2, 3], 4: [4, 1, 4, 4], 5: [3, 1, 2, 5] }
export function suggest(answers: number[], manual: number, quiet: boolean) {
  const [first = -1, goal = -1, duration = -1, pace = -1] = answers
  const index = manual >= 0 ? manual : goal >= 0 ? leaning[goal]?.[first] ?? goal : first
  return {
    character: characters[index]?.id ?? null,
    minutes: [1, 5, 12, 20][duration] ?? 1,
    paced: pace === 0,
    quiet,
    prompt: first >= 0 ? first : null,
    source: manual >= 0 ? 'manual' : goal >= 0 ? 'goal' : first >= 0 ? 'feeling' : 'browse',
  }
}

// Keep the suggested reason and the breath timings out of the persisted record.
export function restorePath(value: unknown) {
  const raw = value as Record<string, unknown> | null
  const v = raw?.version === 1 ? raw : {}
  return {
    version: 1,
    character: characters.find((c) => c.id === v.character)?.id ?? null,
    minutes: typeof v.minutes === 'number' && [1, 5, 12, 20].includes(v.minutes) ? v.minutes : 1,
    // Counts are on unless a person turned them off. Older versions saved "off" for anyone who skipped the first questions.
    paced: v.paced !== false || (!v.character && !raw?.path),
    quiet: v.quiet === true,
    anchor: ['morning', 'evening', ...moments].find((name) => name === v.anchor) ?? null,
    start: startOf(v.character, v.start),
    spark: typeof v.spark === 'string' && /^\d{4}-\d\d-\d\d$/.test(v.spark) ? v.spark : null,
  }
}
/** Two breaths in and one out, in seconds. Null asks for another try. */
export function matched(c: (typeof characters)[number], [first, out, second]: number[]): [number, number] | null {
  const parts = [first, out, second]
  if (!parts.every((n) => Number.isFinite(n) && n! >= 0.5 && n! <= 20)) return null
  const [a, b] = c.counts
  // The character keeps its shape. Only its length moves, and never past its own counts.
  const scale = Math.min(1, Math.max(0.6, ((first! + second!) / 2 + out!) / (a + b)))
  return [Math.max(2, half(a * scale)), Math.max(2, half(b * scale))]
}
const half = (n: number) => Math.round(n * 2) / 2
/** The counts for a day of the first cycle. A matched start grows into the character's own in a week. */
export function grown(c: (typeof characters)[number], start: readonly number[] | null, day: number): readonly [number, number] {
  const [a, b] = c.counts
  if (!start) return c.counts
  const k = Math.min(1, Math.max(0, day - 1) / 7)
  return [half(start[0]! + (a - start[0]!) * k), half(start[1]! + (b - start[1]!) * k)]
}
// Only rounded counts below the character's own are kept, never the timings behind them.
function startOf(id: unknown, raw: unknown): [number, number] | null {
  const c = characters.find((item) => item.id === id)
  if (!c || !Array.isArray(raw) || raw.length !== 2) return null
  const fits = raw.every((n, i) => typeof n === 'number' && n >= 2 && n * 2 === Math.round(n * 2) && n <= c.counts[i]!)
  return fits && raw.join() !== c.counts.join() ? [raw[0], raw[1]] : null
}
