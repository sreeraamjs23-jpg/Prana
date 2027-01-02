// A plan made for one person: a few weeks that follow what they want and how each practice felt.
// Everything is worked out on this phone with plain rules. None of it holds the breath.
import { standalone, usualPace } from './library.mts'
import { localDay } from './progress.mts'
import type { Sit } from './stats.mts'

type Goal = { name: string; line: string; main: string; others: [string, string]; ladder: [number, number][] }
export const goals: Record<string, Goal> = {
  rest: { name: 'Softer evenings', line: 'Let go of the day a little sooner.', main: 'long-exhale', others: ['bhramari', 'chandra-bhedi'], ladder: [[3, 4], [3, 5], [3, 6], [4, 7], [4, 8]] },
  clear: { name: 'A clearer head', line: 'One thing at a time, for longer.', main: 'sama-vritti', others: ['anulom-vilom', 'resonance'], ladder: [[4, 4], [4.5, 4.5], [5, 5], [5.5, 5.5], [6, 6]] },
  steady: { name: 'Steady on hard days', line: 'A breath you can reach for anywhere.', main: 'long-exhale', others: ['sama-vritti', 'bhramari'], ladder: [[3, 4], [3, 5], [4, 6], [5, 7], [5, 8]] },
  fresh: { name: 'Brighter mornings', line: 'Start the day before it starts you.', main: 'deep-breath', others: ['surya-bhedi', 'ujjayi'], ladder: [[4, 4], [4.5, 4.5], [5, 5], [5.5, 5.5], [6, 6]] },
}
export const LENGTHS = [5, 10, 15, 20, 30], DAYS = [3, 5, 7], WEEKS = [2, 4, 6]
/** The first sessions of a plan are free, like the first days of a path. */
export const FREE_SESSIONS = 3
/** Hands and voice tire before the breath does. */
const LONGEST: Record<string, number> = { bhramari: 10, 'surya-bhedi': 10, 'chandra-bhedi': 15, 'anulom-vilom': 15, ujjayi: 15 }

export type Done = { on: string; at: number }
export type Programme = { version: 1; goal: string; minutes: number; days: number; weeks: number; base: number; made: string; done: Done[] }
const dateKey = (v: unknown): v is string => typeof v === 'string' && /^\d{4}-\d\d-\d\d$/.test(v) && Number.isFinite(Date.parse(v))
export const total = (p: Programme) => p.days * p.weeks

export function readProgramme(raw: unknown): Programme | null {
  const p = raw as Programme | null
  if (!p || typeof p !== 'object' || p.version !== 1 || !Object.prototype.hasOwnProperty.call(goals, p.goal)) return null
  if (!LENGTHS.includes(p.minutes) || !DAYS.includes(p.days) || !WEEKS.includes(p.weeks) || !dateKey(p.made)) return null
  const seen = new Set<string>()
  const done = (Array.isArray(p.done) ? p.done : [])
    .filter((d) => dateKey(d?.on) && Number.isSafeInteger(d.at) && d.at > 0 && !seen.has(d.on) && !!seen.add(d.on))
    .map(({ on, at }) => ({ on, at })).slice(0, p.days * p.weeks)
  return { version: 1, goal: p.goal, minutes: p.minutes, days: p.days, weeks: p.weeks, base: p.base === 1 ? 1 : 0, made: p.made, done }
}
/** Someone who has practised twenty times begins one step up, unless they asked for a gentler start. */
export function makeProgramme(choice: Pick<Programme, 'goal' | 'minutes' | 'days' | 'weeks'>, history: readonly Sit[], gentle: boolean, now: Date): Programme {
  const p = readProgramme({ version: 1, ...choice, base: !gentle && history.length >= 20 ? 1 : 0, made: localDay(now), done: [] })
  if (!p) throw new RangeError('Unknown plan')
  return p
}
const felt = (history: readonly Sit[], at: number) => history.find((r) => r.time === at)

export type Next = { number: number; week: number; practice: string; minutes: number; pace: number[] | null; why: string }
/** The next session, or null once the plan is finished. */
export function nextSession(p: Programme, history: readonly Sit[], quiet = false): Next | null {
  const n = p.done.length
  if (n >= total(p)) return null
  const goal = goals[p.goal]!
  const week = Math.floor(n / p.days), day = n % p.days
  const records = p.done.map((d) => felt(history, d.at))
  const hard = records.filter((r) => r?.feeling === 'Uncomfortable')
  const last = records[n - 1]
  const rung = Math.max(0, Math.min(goal.ladder.length - 1, p.base + week - hard.length))
  // A practice that felt uncomfortable leaves the plan. Quiet practice keeps the hum out.
  const others = goal.others.filter((id) => !hard.some((r) => r!.practice === id) && !(quiet && id === 'bhramari'))
  let practice = goal.main, why = ''
  if (last?.feeling === 'Uncomfortable') why = 'Shorter and easier today, because last time felt uncomfortable.'
  else if (week > 0 && day === p.days - 1) {
    const calm = (id: string) => history.filter((r) => r.practice === id && r.feeling === 'Calmer').length
    const best = [goal.main, ...others].sort((a, b) => calm(b) - calm(a))[0]!
    if (calm(best) >= 2) {
      practice = best
      why = 'You chose Calmer after this one ' + calm(best) + ' times.'
    }
  } else if (day % 2 === 1 && others.length) {
    practice = others[(week + (day >> 1)) % others.length]!
    why = p.done.some((d) => felt(history, d.at)?.practice === practice) ? '' : 'Something new beside your main breath.'
  }
  const grow = Math.min(1, 0.6 + 0.2 * week) * (last?.feeling === 'Uncomfortable' ? 0.5 : 1)
  const minutes = Math.min(LONGEST[practice] ?? 30, Math.max(2, Math.round(p.minutes * grow)))
  const main = practice === goal.main
  if (!why && main) {
    const before = Math.max(0, Math.min(goal.ladder.length - 1, p.base + week - 1 - hard.length))
    why = week && !day && rung > before ? 'A new week, and a slightly longer breath.' : n ? 'Your main breath, at a pace you know.' : 'An easy start. It grows only as far as you like.'
  }
  const item = standalone.find((s) => s.id === practice)!
  const [a, b] = goal.ladder[rung]!
  return { number: n + 1, week: week + 1, practice, minutes, pace: main ? [a, 0, b, 0] : item.paces?.[usualPace(item)] ?? null, why }
}
/** One session a day moves the plan on. Missed days cost nothing. */
export function recordSession(p: Programme, at: number): Programme {
  const on = localDay(new Date(at))
  if (p.done.length >= total(p) || p.done.some((d) => d.on === on)) return p
  return { ...p, done: [...p.done, { on, at }] }
}
export const doneToday = (p: Programme, now: Date) => p.done.some((d) => d.on === localDay(now))
