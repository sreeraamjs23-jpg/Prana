// What keeps progress whole while the app around it changes. Runs before anything else reads storage.
import { KEYS, LIMIT, type Key } from './vault.mts'
import { restoreProgress } from './progress.mts'

export type Store = Pick<Storage, 'getItem' | 'setItem' | 'removeItem'>
export type Data = Partial<Record<Key, string>>
type Rescue = { rev: number; build: number; saved: number; data: Data }

const parse = (text: unknown): any => {
  try {
    return typeof text === 'string' && text.length <= LIMIT * 2 ? JSON.parse(text) : null
  } catch {
    return null
  }
}
const whole = (n: unknown) => (Number.isSafeInteger(n) && (n as number) > 0 ? (n as number) : 0)
const object = (v: unknown) => !!v && typeof v === 'object' && !Array.isArray(v)
/** Can the player use what is stored under this key? Single records are checked later, one by one. */
function sound(key: Key, text: string | null | undefined) {
  const value = parse(text)
  if (key === 'sessions' || key === 'savedRhythms' || key === 'flows') return Array.isArray(value)
  if (key === 'path' || key === 'preferences' || key === 'rhythm' || key === 'programme') return object(value)
  return value !== null
}
export const readAll = (store: Store): Data =>
  Object.fromEntries(KEYS.map((key) => [key, store.getItem(key)]).filter(([, v]) => v !== null))

/** A rescue copy holds the stored text exactly as it is, even text that no longer reads. */
export const wrap = (data: Data, rev: number, build: number, now: number) =>
  JSON.stringify({ app: 'pranatma', rescue: 1, rev, build, saved: now, data })
export function unwrap(text: unknown): Rescue | null {
  const file = parse(text)
  if (file?.app !== 'pranatma' || file.rescue !== 1 || !object(file.data)) return null
  const data: Data = {}
  for (const key of KEYS)
    if (Object.prototype.hasOwnProperty.call(file.data, key) && typeof file.data[key] === 'string') data[key] = file.data[key]
  return { rev: whole(file.rev), build: whole(file.build), saved: whole(file.saved), data }
}

/**
 * Changes to saved data, oldest first. To change a format, add a step at the end and never edit an
 * earlier one. A step gets every stored value as text and returns the new set.
 */
export const steps: ((data: Data) => Data)[] = [
  // 1: path versions 1 and 2 become version 3.
  (data) => (data.path === undefined ? data : { ...data, path: JSON.stringify(restoreProgress(parse(data.path))) }),
]

const size = (data: Data) => {
  const raw = parse(data.path), path = restoreProgress(raw)
  const sessions = parse(data.sessions), rhythms = parse(data.savedRhythms)
  return {
    sessions: Array.isArray(sessions) ? sessions.length : 0,
    rhythms: Array.isArray(rhythms) ? rhythms.length : 0,
    active: path.active.length,
    advanced: path.advanced.length,
    completed: path.completed.length,
    lessons: path.lessons.length,
    kept: Object.values(path.kept).reduce((n, days) => n + days.length, 0),
    character: path.character ? 1 : 0,
  }
}
/** What `after` holds less of than `before`. Empty when nothing is lost. */
export function lost(before: Data, after: Data): string[] {
  const a = size(before), b = size(after)
  return [
    ...(Object.keys(a) as (keyof typeof a)[]).filter((name) => b[name] < a[name]),
    ...KEYS.filter((key) => before[key] !== undefined && after[key] === undefined),
  ]
}
/** Every step or none. Data that would come out smaller stays exactly as it was. */
export function migrate(data: Data, from: number, list = steps): { data: Data; schema: number } {
  try {
    const next = list.slice(from).reduce((now, step) => step({ ...now }), data)
    if (!lost(data, next).length) return { data: next, schema: Math.max(from, list.length) }
  } catch { /* The stored data is untouched. */ }
  return { data, schema: from }
}

/** Writes all changes, or puts back what was there. */
function put(store: Store, next: Data) {
  const before = Object.keys(next).map((key) => [key, store.getItem(key)] as const)
  try {
    for (const [key, value] of Object.entries(next)) if (store.getItem(key) !== value) store.setItem(key, value!)
    return true
  } catch {
    for (const [key, value] of before)
      try {
        value === null ? store.removeItem(key) : store.setItem(key, value)
      } catch { /* A full phone still holds its first value. */ }
    return false
  }
}

type Shelf = { read: (slot: string) => string; write: (slot: string, text: string) => void }
export const SLOTS = ['latest', 'day', 'update'] as const
const DAY = 864e5
/**
 * Opens what is stored: takes a copy when the app was updated, brings back anything that no longer
 * reads or that Android had not finished writing, then runs the steps this data has not had yet.
 */
export function prepare(store: Store, shelf: Shelf | null, build: number, now: number) {
  const data = readAll(store)
  const rev = whole(Number(store.getItem('rev'))), last = whole(Number(store.getItem('build')))
  const copies = shelf ? SLOTS.map((slot) => unwrap(shelf.read(slot))).filter((c) => c !== null).sort((a, b) => b.rev - a.rev) : []
  const fixed: Data = {}
  const empty = !Object.keys(data).length
  const newest = copies[0]
  // The phone closed the app before its last changes reached the web view's storage.
  const behind = !!newest && newest.rev > rev
  for (const key of KEYS) {
    if (behind && sound(key, newest.data[key])) {
      if (newest.data[key] !== data[key]) fixed[key] = newest.data[key]!
      continue
    }
    // A value that is simply absent was never written, or was replaced on purpose.
    if (data[key] === undefined || sound(key, data[key])) continue
    const copy = copies.find((c) => sound(key, c.data[key]))
    if (copy) fixed[key] = copy.data[key]!
    // Set the unreadable text aside as well, so that the next save does not erase it.
    put(store, { [key + '.damaged']: data[key] } as Data)
  }
  // Before this version touches anything, keep what the one before it left.
  if (shelf && !empty && last !== build) shelf.write('update', wrap(data, rev, last, now))
  else if (shelf && !empty && !Object.keys(fixed).length) {
    const day = copies.length ? unwrap(shelf.read('day')) : null
    if (!day || now - day.saved >= DAY || day.saved > now) shelf.write('day', wrap(data, rev, build, now))
  }
  const ready = { ...data, ...fixed }
  const schema = whole(Number(store.getItem('schema')))
  const moved = migrate(ready, Object.keys(fixed).length ? 0 : schema)
  const done = put(store, moved.data)
  if (done) put(store, { schema: String(moved.schema), build: String(build), rev: String(Math.max(rev, newest?.rev ?? 0)) } as Data)
  return { mended: done && Object.keys(fixed).length > 0, rev: Math.max(rev, newest?.rev ?? 0) }
}

// ---- A practice that is still open ----

/** How a practice closed. Records from before 2.3.0 have none. */
export type Ending = 'completed' | 'stopped' | 'interrupted'
export type Phase = { kind: number; start: number; end: number; cycle?: number; next?: string }
/** When each counted in-breath and each whole cycle ends, leaving out any before someone joined. */
export function marks(phases: Phase[], late = 0) {
  const spans = new Map<string, [number, number]>()
  let part = 0
  for (const p of phases) {
    // A flow counts its rounds afresh after each change of technique.
    if (p.next) part++
    if (!p.cycle || p.kind === 4) continue
    const id = part + '-' + p.cycle
    const [from, to] = spans.get(id) ?? [p.start, p.end]
    spans.set(id, [Math.min(from, p.start), Math.max(to, p.end)])
  }
  const tidy = (n: number) => Math.round(n * 1000) / 1000
  return {
    breaths: phases.filter((p) => p.kind === 0 && p.start >= late).map((p) => tidy(p.end)),
    cycles: [...spans.values()].filter(([from]) => from >= late).map(([, to]) => tidy(to)),
  }
}
export const reached = (times: number[], at: number) => times.filter((t) => t <= at + 0.001).length

export const WORTH = 15, ENOUGH = 0.8
/** One whole cycle is a practice. Without counts, a quarter of a minute is. */
export const worthKeeping = (seconds: number, cycles: number) => seconds >= 1 && (cycles > 0 || seconds >= WORTH)

export type Draft = {
  key: string; start: number; late: number; total: number; lesson: boolean; planned?: boolean
  at: number; when: number; breaths: number[]; cycles: number[]; record: Record<string, unknown>
}
const times = (v: unknown): number[] => (Array.isArray(v) ? v.filter((n) => Number.isFinite(n) && n >= 0).slice(0, 5000) : [])
/**
 * Turns an abandoned practice into a history record. `clock` is the phone's own count, "milliseconds
 * time-of-day", which goes on while the page is asleep.
 */
export function salvage(text: unknown, clock: unknown, now: number) {
  const d = parse(text)
  if (!object(d) || !object(d.record) || typeof d.key !== 'string' || !/^[a-zA-Z0-9-]{1,70}$/.test(d.key)) return null
  const start = whole(d.start)
  if (!start || start > now + DAY) return null
  const own = { at: Number.isFinite(d.at) ? d.at : 0, when: whole(d.when) }
  const [ms, day] = typeof clock === 'string' ? clock.split(' ').map(Number) : []
  const phone = { at: Number.isFinite(ms) ? ms! / 1000 : 0, when: whole(day) }
  const last = phone.at > own.at ? phone : own
  const late = Number.isFinite(d.late) && d.late > 0 ? d.late : 0
  const total = Number.isFinite(d.total) && d.total > 0 ? Math.min(d.total, 86400) : 0
  const at = Math.min(last.at, total || 7200)
  const seconds = at - late
  const cycles = reached(times(d.cycles), at), breaths = reached(times(d.breaths), at)
  if (!worthKeeping(seconds, cycles)) return null
  const finished = total > 0 && at >= total - 0.5
  const when = Math.min(now, Math.max(start, last.when))
  const record: Record<string, unknown> = { ...d.record, key: d.key, time: when, length: seconds, ended: finished ? 'completed' : 'interrupted' }
  delete record.breaths
  delete record.cycles
  if (breaths) record.breaths = breaths
  if (cycles) record.cycles = cycles
  return { record, key: d.key as string, when, seconds, lesson: d.lesson === true && total > 0 && seconds >= total * ENOUGH, planned: d.planned === true && total > 0 && seconds >= total * ENOUGH }
}
/** One practice, one record. Older records carry no key, so only exact copies of those are dropped. */
export function once<T extends Record<string, unknown>>(rows: T[]): T[] {
  const seen = new Set<string>()
  return rows.filter((r) => {
    const id = typeof r.key === 'string' ? 'k' + r.key : JSON.stringify(r)
    if (seen.has(id)) return false
    seen.add(id)
    return true
  })
}
