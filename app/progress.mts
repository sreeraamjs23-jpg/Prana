import { characters, restorePath } from './discovery.mts'
import { pathOf, paths } from './paths.mts'
export function localDay(date = new Date()) {
  return [
    date.getFullYear(),
    String(date.getMonth() + 1).padStart(2, '0'),
    String(date.getDate()).padStart(2, '0'),
  ].join('-')
}
function dateKey(value: unknown): value is string {
  if (typeof value !== 'string' || !/^\d{4}-\d\d-\d\d$/.test(value)) return false
  const d = new Date(value + 'T12:00:00')
  return Number.isFinite(+d) && localDay(d) === value
}
const receipt = (id: unknown): id is string => typeof id === 'string' && /^[a-zA-Z0-9-]{1,70}$/.test(id)
function list(raw: unknown, valid: (x: unknown) => x is string, max: number) {
  return Array.isArray(raw) ? [...new Set(raw.filter(valid))].slice(-max) : []
}
/** 'first' is the character's own path. Everyone begins there. */
const wayOf = (id: unknown): string => pathOf(id)?.id ?? 'first'
type Cycle = { cycle: number; character: string | null; on: string; path: string }
// Finished cycles, oldest first. Numbers always follow the order, whatever was stored.
function history(raw: unknown): Cycle[] {
  const rows = (Array.isArray(raw) ? raw : []).filter((x) => x && typeof x === 'object' && dateKey(x.on)).slice(-99)
  return rows.map((x, i) => ({ cycle: i + 1, character: characters.find((c) => c.id === x.character)?.id ?? null, on: x.on, path: wayOf(x.path) }))
}
// Version 2 kept every practice day but not where one cycle ended and the next began.
function rebuilt(advanced: string[], current: number): Cycle[] {
  const past = Math.floor((advanced.length - current) / 21)
  return Array.from({ length: Math.max(0, past) }, (_, i) => ({ cycle: i + 1, character: null, on: advanced[21 * i + 20]!, path: 'first' }))
}
// Where someone paused each other path. A finished one moves to `completed` instead.
function places(raw: unknown, now: string): Record<string, string[]> {
  const out: Record<string, string[]> = {}
  if (!raw || typeof raw !== 'object') return out
  for (const id of ['first', ...paths.map((p) => p.id)]) {
    const days = Object.prototype.hasOwnProperty.call(raw, id) ? list((raw as Record<string, unknown>)[id], dateKey, 20) : []
    if (id !== now && days.length) out[id] = days
  }
  return out
}
export function restoreProgress(raw: unknown) {
  const input = raw as Record<string, unknown> | null
  // A version this app does not know yet still holds the same days. Never start someone over because of a number.
  const known = Number.isInteger(input?.version) && (input!.version as number) >= 2
  const v = known ? input! : {}
  const base = restorePath(known ? { ...input, version: 1 } : input)
  const spark = dateKey(base.spark) ? base.spark : null
  const lessons = known ? list(v.lessons, dateKey, 21) : spark ? [spark] : []
  const path = known ? wayOf(v.path) : 'first'
  const advanced = list([...list(v.advanced, dateKey, 3660), ...lessons], dateKey, 3660)
  return {
    ...base,
    version: 3,
    spark,
    path,
    lessons,
    kept: places(v.kept, path),
    active: list([...list(v.active, dateKey, 3660), ...lessons], dateKey, 3660),
    advanced,
    completed: input?.version === 2 ? rebuilt(advanced, lessons.length) : history(v.completed),
    // The day someone plans to be back. Missed days cost nothing with or without it.
    rest: dateKey(v.rest) ? v.rest : null,
    receipts: list(v.receipts, receipt, 256),
  }
}
type Progress = ReturnType<typeof restoreProgress>
type Event = { day: string; id: string; source: 'trial' | 'lesson' | 'general'; seconds: number }
export function recordDay(p: Progress, e: Event) {
  if (
    !dateKey(e.day) ||
    !receipt(e.id) ||
    p.receipts.includes(e.id) ||
    !Number.isFinite(e.seconds) ||
    e.seconds <= 0
  )
    return p
  // Three first breaths light the Spark. Day 1 is still waiting, whole.
  const first = e.source === 'trial' && !p.spark && !p.lessons.length
  // One lesson a day on each path. A path started today is not finished for the day.
  const advance =
    e.source === 'lesson' && !p.lessons.includes(e.day) && p.lessons.length < 21
  const counts = first || advance || e.seconds >= 60
  return restoreProgress({
    ...p,
    receipts: [...p.receipts, e.id],
    rest: advance ? null : p.rest,
    spark: p.spark || (first || advance ? e.day : null),
    active: counts ? [...p.active, e.day] : p.active,
    advanced: advance ? [...p.advanced, e.day] : p.advanced,
    lessons: advance ? [...p.lessons, e.day] : p.lessons,
  })
}
/** Move to a path. A finished one is remembered, an unfinished one keeps its place. */
export function choosePath(p: Progress, next: string, on: string): Progress {
  const id = wayOf(next), done = p.lessons.length === 21
  if (id === p.path && !done) return p
  const kept = { ...p.kept }
  const completed = done ? history([...p.completed, { character: p.character, on, path: p.path }]) : p.completed
  if (!done && p.lessons.length) kept[p.path] = p.lessons
  const lessons = kept[id] ?? []
  delete kept[id]
  return { ...p, path: id, lessons, kept, completed }
}
export const repeatPath = (p: Progress, on: string): Progress => (p.lessons.length < 21 ? p : choosePath(p, p.path, on))
/** Practices done so far on any path, whether or not it is the one being walked. */
const daysOn = (p: Progress, path: string) => (path === p.path ? p.lessons : p.kept[path] ?? [])
export const doneOn = (p: Progress, path: string) => daysOn(p, path).length
const rounds = (p: Progress, path: string) => p.completed.filter((c) => c.path === path).length
export const cycleOf = (p: Progress) => rounds(p, p.path) + 1
/** How often one shield was earned. Day 0 is the cup for a whole path. */
export function earned(p: Progress, day: number, path = p.path) {
  const goal = day || 21
  const times = rounds(p, path) + (doneOn(p, path) >= goal ? 1 : 0)
  if (path !== 'first') return times
  // Practice days recorded before cycles were tracked still keep their shield.
  // A day shared with the first path is in `advanced` once, so it belongs to the first path here.
  const own = daysOn(p, 'first')
  const elsewhere = paths.reduce((n, { id }) => n + rounds(p, id) * 21 + daysOn(p, id).filter((d) => !own.includes(d)).length, 0)
  return Math.max(times, p.advanced.length - elsewhere >= goal ? 1 : 0)
}
export const REST_MAX = 14
/** Whole days left in a chosen rest, or 0. */
export function restDays(p: Progress, today: string) {
  if (!p.rest) return 0
  const days = Math.round((Date.parse(p.rest) - Date.parse(today)) / 86400000)
  return days > 0 && days <= REST_MAX ? days : 0
}
export function stage(n: number) {
  return n >= 21 ? 'Constellation' : n >= 15 ? 'Radiant' : n >= 8 ? 'Flame' : 'Spark'
}
