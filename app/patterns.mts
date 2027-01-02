// A closer look at someone's own sessions. It counts what they told the app and never guesses.
import type { Sit } from './stats.mts'
type Label = (r: Sit) => string
export type Finding = { kind: 'practice' | 'time' | 'length'; name: string; calm: number; of: number }

/** Fewer answers than this say nothing yet, so nothing is said. */
export const ENOUGH_ANSWERS = 5
const answers = ['Calmer', 'Energised', 'Same', 'Uncomfortable']
const parts: [string, (h: number) => boolean][] = [
  ['in the morning', (h) => h >= 5 && h < 12], ['around midday', (h) => h >= 12 && h < 17],
  ['in the evening', (h) => h >= 17 && h < 21], ['at night', (h) => h >= 21 || h < 5],
]
const lengths: [string, (s: number) => boolean][] = [
  ['under 5 minutes', (s) => s < 300], ['5 to 10 minutes', (s) => s >= 300 && s <= 600], ['over 10 minutes', (s) => s > 600],
]
export function patterns(all: readonly Sit[], now: Date, label: Label) {
  const rows = all.filter((r) => r.time <= +now)
  const rated = rows.filter((r) => answers.includes(r.feeling ?? ''))
  const weigh = (kind: Finding['kind'], groups: Map<string, Sit[]>): Finding[] =>
    [...groups].map(([name, list]) => ({ kind, name, calm: list.filter((r) => r.feeling === 'Calmer').length, of: list.length }))
      .filter((f) => f.of >= ENOUGH_ANSWERS && f.calm)
      .sort((a, b) => b.calm / b.of - a.calm / a.of || b.of - a.of)
  const group = (name: (r: Sit) => string | undefined) => {
    const out = new Map<string, Sit[]>()
    for (const r of rated) {
      const key = name(r)
      if (key) out.set(key, [...(out.get(key) ?? []), r])
    }
    return out
  }
  const practice = weigh('practice', group(label))
  const time = weigh('time', group((r) => parts.find(([, is]) => is(new Date(r.time).getHours()))?.[0]))
  const length = weigh('length', group((r) => lengths.find(([, is]) => is(r.length))?.[0]))
  const months = Array.from({ length: 12 }, (_, i) => {
    const date = new Date(now.getFullYear(), now.getMonth() - 11 + i, 1)
    const own = rows.filter((r) => { const d = new Date(r.time); return d.getFullYear() === date.getFullYear() && d.getMonth() === date.getMonth() })
    return { date, sessions: own.length, seconds: own.reduce((sum, r) => sum + r.length, 0) }
  })
  return {
    rated: rated.length,
    needed: Math.max(0, ENOUGH_ANSWERS - rated.length),
    /** The clearest finding of each kind, practice first. */
    findings: [practice[0], time[0], length[0]].filter((f): f is Finding => !!f),
    practice, time, length, months,
  }
}
export function say({ kind, name, calm, of }: Finding) {
  const share = calm === of ? `all ${of} times` : `${calm} of ${of} times`
  return kind === 'practice' ? `After ${name}, you chose Calmer ${share}.`
    : kind === 'time' ? `When you practised ${name}, you chose Calmer ${share}.`
    : `After sessions of ${name}, you chose Calmer ${share}.`
}
