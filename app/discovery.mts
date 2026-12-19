export const characters = [
  {
    id: 'spark',
    name: 'Racing Spark',
    practice: 'Lunar Brake',
    counts: [3, 4],
    color: '#80cfff',
    line: 'Your next idea arrives before the last one rests.',
    weeks: ['Soften the jaw', 'Ease the exhale', 'Alternate sides'],
  },
  {
    id: 'giant',
    name: 'Foggy Giant',
    practice: 'Morning Light',
    counts: [3, 3],
    color: '#ffb15d',
    line: 'You find momentum one small beginning at a time.',
    weeks: ['Sit tall', 'Find an even pace', 'Let cues fade'],
  },
  {
    id: 'alchemist',
    name: 'Scattered Alchemist',
    practice: 'One Thread',
    counts: [4, 4],
    color: '#c2a1ff',
    line: 'Your attention has many places it wants to go.',
    weeks: ['Follow one light', 'Count pairs', 'Alternate sides'],
  },
  {
    id: 'sentinel',
    name: 'Quiet Sentinel',
    practice: 'Gentle Resonance',
    counts: [3, 4],
    color: '#ffa4b6',
    line: 'You notice what others carry.',
    weeks: ['Relax shoulders', 'Explore a hum', 'Rest in quiet'],
  },
  {
    id: 'architect',
    name: 'Driven Architect',
    practice: 'Steady Arc',
    counts: [4, 4],
    color: '#f5cd84',
    line: 'You like a clear structure. Today the skill is ease.',
    weeks: ['Find balance', 'Let cues fade', 'Observe freely'],
  },
  {
    id: 'vessel',
    name: 'Timeless Vessel',
    practice: 'Daily Rhythm',
    counts: [4, 4],
    color: '#6fe2bd',
    line: 'You make room for a quiet ritual that lasts.',
    weeks: ['Notice movement', 'Pick a time', 'Settle at dusk'],
  },
] as const

export function suggest(answers: number[], manual: number, quiet: boolean) {
  const [first = -1, goal = -1, duration = -1, pace = -1] = answers
  const index = manual >= 0 ? manual : goal >= 0 ? goal : first
  return {
    character: characters[index]?.id ?? null,
    minutes: [1, 5, 12, 20][duration] ?? 1,
    paced: pace === 0,
    quiet,
    prompt: first >= 0 ? first : null,
    source: manual >= 0 ? 'manual' : goal >= 0 ? 'goal' : first >= 0 ? 'feeling' : 'browse',
  }
}

// Keep the suggested reason and the ember sample out of the persisted record.
export function restorePath(value: unknown) {
  const raw = value as Record<string, unknown> | null
  const v = raw?.version === 1 ? raw : {}
  return {
    version: 1,
    character: characters.find((c) => c.id === v.character)?.id ?? null,
    minutes: typeof v.minutes === 'number' && [1, 5, 12, 20].includes(v.minutes) ? v.minutes : 1,
    paced: v.paced === true,
    quiet: v.quiet === true,
    anchor: v.anchor === 'morning' || v.anchor === 'evening' ? v.anchor : null,
    spark: typeof v.spark === 'string' && /^\d{4}-\d\d-\d\d$/.test(v.spark) ? v.spark : null,
  }
}
export class Ember {
  private start: number | null = null
  begin(now: number) {
    this.start = now
  }
  cancel() {
    this.start = null
  }
  finish(now: number) {
    const ms = this.start === null ? 0 : now - this.start
    this.cancel()
    return Number.isFinite(ms) && ms >= 300 ? Math.round(ms / 100) / 10 : null
  }
}
