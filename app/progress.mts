import { characters, restorePath } from './discovery.mts'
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
type Cycle = { cycle: number; character: string | null; on: string }
// Finished cycles, oldest first. Numbers always follow the order, whatever was stored.
function history(raw: unknown): Cycle[] {
  const rows = (Array.isArray(raw) ? raw : []).filter((x) => x && typeof x === 'object' && dateKey(x.on)).slice(-99)
  return rows.map((x, i) => ({ cycle: i + 1, character: characters.find((c) => c.id === x.character)?.id ?? null, on: x.on }))
}
// Version 2 kept every practice day but not where one cycle ended and the next began.
function rebuilt(advanced: string[], current: number): Cycle[] {
  const past = Math.floor((advanced.length - current) / 21)
  return Array.from({ length: Math.max(0, past) }, (_, i) => ({ cycle: i + 1, character: null, on: advanced[21 * i + 20]! }))
}
export function restoreProgress(raw: unknown) {
  const input = raw as Record<string, unknown> | null
  const known = input?.version === 2 || input?.version === 3
  const v = known ? input! : {}
  const base = restorePath(known ? { ...input, version: 1 } : input)
  const spark = dateKey(base.spark) ? base.spark : null
  const lessons = known ? list(v.lessons, dateKey, 21) : spark ? [spark] : []
  const advanced = list([...list(v.advanced, dateKey, 3660), ...lessons], dateKey, 3660)
  return {
    ...base,
    version: 3,
    spark,
    lessons,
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
  const first = e.source === 'trial' && !p.spark && !p.lessons.length
  const advance =
    (first || e.source === 'lesson') && !p.advanced.includes(e.day) && p.lessons.length < 21
  const counts = advance || e.seconds >= 60
  return restoreProgress({
    ...p,
    receipts: [...p.receipts, e.id],
    rest: advance ? null : p.rest,
    spark: p.spark || (advance ? e.day : null),
    active: counts ? [...p.active, e.day] : p.active,
    advanced: advance ? [...p.advanced, e.day] : p.advanced,
    lessons: advance ? [...p.lessons, e.day] : p.lessons,
  })
}
export function repeatPath(p: Progress, on: string): Progress {
  if (p.lessons.length < 21) return p
  return { ...p, lessons: [], completed: history([...p.completed, { character: p.character, on }]) }
}
export const cycleOf = (p: Progress) => p.completed.length + 1
/** How often one shield was earned. Day 0 is the cup for a whole cycle. */
export function earned(p: Progress, day: number) {
  const times = p.completed.length + (p.lessons.length >= (day || 21) ? 1 : 0)
  // Practice days recorded before cycles were tracked still keep their shield.
  return Math.max(times, p.advanced.length >= (day || 21) ? 1 : 0)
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
