import { restorePath } from './discovery.mts'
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
export function restoreProgress(raw: unknown) {
  const input = raw as Record<string, unknown> | null
  const v = input?.version === 2 ? input : {}
  const base = restorePath(input?.version === 2 ? { ...input, version: 1 } : input)
  const spark = dateKey(base.spark) ? base.spark : null
  const lessons = input?.version === 2 ? list(v.lessons, dateKey, 21) : spark ? [spark] : []
  return {
    ...base,
    version: 2,
    spark,
    lessons,
    active: list([...list(v.active, dateKey, 3660), ...lessons], dateKey, 3660),
    advanced: list([...list(v.advanced, dateKey, 3660), ...lessons], dateKey, 3660),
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
    spark: p.spark || (advance ? e.day : null),
    active: counts ? [...p.active, e.day] : p.active,
    advanced: advance ? [...p.advanced, e.day] : p.advanced,
    lessons: advance ? [...p.lessons, e.day] : p.lessons,
  })
}
export function repeatPath(p: Progress) {
  return p.lessons.length === 21 ? { ...p, lessons: [] as string[] } : p
}
export function stage(n: number) {
  return n >= 21 ? 'Constellation' : n >= 15 ? 'Radiant' : n >= 8 ? 'Flame' : 'Spark'
}
