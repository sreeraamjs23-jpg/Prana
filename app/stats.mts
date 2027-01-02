import { localDay } from './progress.mts'
// Everything here is counted on the phone from sessions the person finished. Nothing is estimated.
export type Sit = {
  id: number; time: number; length: number; source?: string; practice?: string; day?: number; character?: string
  breaths?: number; feeling?: string; ended?: string
}
type Label = (r: Sit) => string
export type Letter = NonNullable<ReturnType<typeof letter>>
type Summary = ReturnType<typeof summarise>

const plural = (n: number, one: string, many = one + 's') => n.toLocaleString('en') + ' ' + (n === 1 ? one : many)
const times = (n: number) => (n === 1 ? 'once' : n === 2 ? 'twice' : n + ' times')
export function duration(seconds: number) {
  const minutes = Math.round(seconds / 60)
  if (minutes < 1) return 'a moment'
  if (minutes < 60) return plural(minutes, 'minute')
  // Joined by spaces that never break across two lines.
  return Math.floor(minutes / 60) + '\u00a0h' + (minutes % 60 ? '\u00a0' + (minutes % 60) + '\u00a0m' : '')
}
export const hourName = (hour: number) => (hour % 12 || 12) + (hour < 12 ? ' AM' : ' PM')
const hourOf = (r: Sit) => new Date(r.time).getHours()
const parts = ['Morning', 'Midday', 'Evening', 'Night']
const partOf = (hour: number) => (hour < 5 || hour >= 21 ? 3 : hour < 12 ? 0 : hour < 17 ? 1 : 2)
/** Hours are a circle, so 11 PM and midnight are neighbours. */
const apart = (a: number, b: number) => Math.min((a - b + 24) % 24, (b - a + 24) % 24)
const shift = (from: Date, days: number) => new Date(from.getFullYear(), from.getMonth(), from.getDate() + days, 12)
const past = (rows: Sit[], now: Date) => rows.filter((r) => r.time <= +now)
const total = (rows: Sit[]) => rows.reduce((sum, r) => sum + r.length, 0)
function daysOf(rows: Sit[], active: string[], now: Date) {
  const today = localDay(now)
  const kept = active.filter((d) => /^\d{4}-\d\d-\d\d$/.test(d) && d <= today)
  // A practice left within its first minute stays in History and never makes a practice day.
  const counted = rows.filter((r) => r.length >= 60 || !r.ended || r.ended === 'completed')
  return new Set([...counted.map((r) => localDay(new Date(r.time))), ...kept])
}
function favourite(rows: Sit[]) {
  let best = 0, hour = 0
  for (let h = 0; h < 24; h++) {
    // Close neighbours count a little less than the hour itself.
    const score = rows.reduce((n, r) => n + [1, 0.4][apart(hourOf(r), h)]! || n, 0)
    if (score > best) [best, hour] = [score, h]
  }
  return hour
}
function tally(rows: Sit[], label: Label) {
  const counts = new Map<string, number>()
  for (const r of rows) counts.set(label(r), (counts.get(label(r)) ?? 0) + 1)
  return [...counts].map(([name, count]) => ({ name, count })).sort((a, b) => b.count - a.count)
}
function longestRun(days: Set<string>) {
  let best = 0, run = 0, next = ''
  for (const key of [...days].sort()) {
    run = key === next ? run + 1 : 1
    best = Math.max(best, run)
    next = localDay(shift(new Date(key + 'T12:00:00'), 1))
  }
  return best
}
export function summarise(all: Sit[], active: string[], now: Date, label: Label) {
  const rows = past(all, now)
  const seconds = total(rows)
  const days = daysOf(rows, active, now)
  const breaths = rows.reduce((n, r) => n + (Number.isInteger(r.breaths) && r.breaths! > 0 && r.breaths! <= r.length ? r.breaths! : 0), 0)
  const ranked = tally(rows, label)
  const mix = ranked.length > 5
    ? [...ranked.slice(0, 4), { name: 'Other practices', count: ranked.slice(4).reduce((n, m) => n + m.count, 0) }]
    : ranked
  const feelings = ['Calmer', 'Energised', 'Same', 'Uncomfortable']
    .map((name) => ({ name, count: rows.filter((r) => r.feeling === name).length }))
    .filter((f) => f.count)
  return {
    sessions: rows.length,
    seconds,
    average: rows.length ? seconds / rows.length : 0,
    breaths,
    days: days.size,
    best: longestRun(days),
    hero: rows.length ? `You’ve gifted yourself ${duration(seconds)} of stillness.` : 'Your first quiet minute is waiting.',
    pattern: rows.length < 3
      ? null
      : `${rows.length} sessions so far. You often settle around ${hourName(favourite(rows))}, most of all with ${ranked[0]!.name}.`,
    times: parts.map((name, i) => ({ name, count: rows.filter((r) => partOf(hourOf(r)) === i).length })),
    mix,
    feelings,
    calendar: Array.from({ length: 28 }, (_, i) => {
      const date = shift(now, i - 27)
      return { key: localDay(date), date, active: days.has(localDay(date)) }
    }),
  }
}
/** A practice someone keeps choosing around this hour. Three times in four weeks makes it usual. */
export function usual(all: Sit[], now: Date) {
  const since = +shift(now, -28)
  const near = past(all, now).filter((r) => r.practice && r.time >= since && apart(hourOf(r), now.getHours()) <= 1)
  const top = tally(near, (r) => r.practice!)[0]
  if (!top || top.count < 3) return null
  return { practice: top.name, hour: favourite(near.filter((r) => r.practice === top.name)) }
}
const wishes = [
  'For the week ahead, pick one door you walk through often. Take one slow breath each time.',
  'For the week ahead, let the out-breath be the easy part.',
  'For the week ahead, give your first quiet minute to the busiest day.',
  'For the week ahead, sit down slowly at least once a day.',
]
/** A short note for the week that ends on the latest Sunday. It never compares one week with another. */
export function letter(all: Sit[], active: string[], now: Date, label: Label) {
  const sunday = shift(now, -now.getDay())
  const from = localDay(shift(sunday, -6)), key = localDay(sunday)
  const known = past(all, now).filter((r) => localDay(new Date(r.time)) <= key)
  if (!known.length) return null
  const rows = known.filter((r) => localDay(new Date(r.time)) >= from)
  const seconds = total(rows)
  const days = new Set([...daysOf(rows, active, now)].filter((d) => d >= from && d <= key)).size
  const lines: string[] = []
  if (rows.length) {
    lines.push(`You sat down to breathe ${times(rows.length)}${rows.length === 1 ? '' : ` on ${plural(days, 'day')}`}. Together that was ${duration(seconds)} for yourself.`)
    const long = rows.reduce((a, b) => (b.length > a.length ? b : a))
    if (rows.length > 1 && long.length >= 60) {
      const when = new Date(long.time)
      lines.push(`Your longest pause was ${duration(long.length)} on ${when.toLocaleDateString('en', { weekday: 'long' })} ${['morning', 'afternoon', 'evening', 'night'][partOf(when.getHours())]}, with ${label(long)}.`)
    }
    const earlier = new Set(known.filter((r) => localDay(new Date(r.time)) < from).map(label))
    const fresh = earlier.size ? rows.map(label).find((name) => !earlier.has(name)) : undefined
    if (fresh) lines.push(`You tried something new, ${fresh}.`)
    const felt = (name: string) => rows.filter((r) => r.feeling === name).length
    if (felt('Calmer')) lines.push(`You told me you felt calmer ${times(felt('Calmer'))}. That is worth remembering.`)
    if (felt('Uncomfortable')) lines.push('One practice felt uncomfortable. Keep this week easy, and breathe normally if it happens again.')
  } else {
    lines.push('This was a quiet week, and that is fine. Rest is part of a practice too.', 'Your place, your shields and your sessions are all where you left them.')
  }
  lines.push(wishes[Math.floor(+sunday / 604800000) % wishes.length]!)
  return { key, from, sessions: rows.length, days, seconds, lines }
}
type Cards = {
  session: { record: Sit; technique: string; rhythm?: string }
  award: { day: number; name: string; cycle: number }
  journey: { summary: Summary; shields: number; character?: string }
  week: { letter: Letter }
}
export type Card = { key: string; eyebrow: string; big: string[]; small: string[]; text: string }
/**
 * The only words that may appear on a shared picture. Each line is built from counts and names that
 * ship with the app, so a note, a feeling, a rhythm someone named or an answer has no way in.
 */
export function card<K extends keyof Cards>(kind: K, data: Cards[K]): Card {
  const made = (eyebrow: string, big: string[], small: string[], text: string): Card => {
    const lines = small.filter(Boolean)
    return { key: [kind, eyebrow, ...big, ...lines].join('|'), eyebrow, big, small: lines, text }
  }
  if (kind === 'session') {
    const { record, technique, rhythm = '' } = data as Cards['session']
    const pause = duration(record.length)
    return made('A quiet pause', ['I paused', `for ${pause}.`], [technique, rhythm], `I paused for ${pause} with Prāṇātma. Join me for a quiet breath.`)
  }
  if (kind === 'award') {
    const { day, name, cycle } = data as Cards['award']
    const round = cycle > 1 ? `Cycle ${cycle} · ` : ''
    return day
      ? made(`${round}Day ${day} of 21`, ['I kept', 'returning.'], [name + ' shield'], `Day ${day} · I earned the ${name} shield on Prāṇātma.`)
      : made(`${round}21 days complete`, ['I came back', 'for 21 days.'], [name], 'I completed the 21-day path on Prāṇātma!')
  }
  if (kind === 'journey') {
    const { summary, shields, character = '' } = data as Cards['journey']
    return made('My quiet journey', [duration(summary.seconds), 'of stillness.'],
      [`${plural(summary.days, 'day')} · ${plural(shields, 'shield')}`, character],
      `I’ve given myself ${duration(summary.seconds)} of stillness with Prāṇātma. Join me for a quiet breath.`)
  }
  const { letter: week } = data as Cards['week']
  return made('My week in breath', [duration(week.seconds), 'to breathe.'], [`${plural(week.sessions, 'pause')} · ${plural(week.days, 'day')}`],
    `This week I gave ${duration(week.seconds)} to my breath with Prāṇātma. Join me for a quiet minute.`)
}
