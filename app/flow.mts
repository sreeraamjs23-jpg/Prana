// A flow joins a few techniques into one session, with one opening, one close and a short rest at each change.
import { compilePractice, standalone } from './library.mts'

export type Step = { practice: string; minutes: number }
export type Flow = { key: string; name: string; steps: Step[] }
export const STEPS_MAX = 6
export const FLOWS_MAX = 20
/** What everyone has: one flow of their own, up to half an hour. */
export const FREE_FLOWS = 1, FREE_MINUTES = 30, MINUTES_MAX = 60
/** Time to change hands and hear what comes next. */
const CHANGE = 10

const gentle = (item: (typeof standalone)[number]) =>
  item.id === 'minute' || !!item.tags && !['box', 'windDown', 'triangle', 'ratio'].includes(item.mode)
/** Techniques without a breath hold, so a long session never asks for one. */
export const flowable = standalone.filter(gentle)
const find = (id: unknown) => flowable.find((item) => item.id === id)
export const stepName = (id: string) => (id === 'minute' ? 'Natural breath' : find(id)?.title ?? '')
export const minutesOf = (steps: readonly Step[]) => steps.reduce((sum, s) => sum + s.minutes, 0)

export function validSteps(raw: unknown): raw is Step[] {
  return Array.isArray(raw) && raw.length > 0 && raw.length <= STEPS_MAX &&
    raw.every((s) => !!find(s?.practice) && Number.isInteger(s.minutes) && s.minutes >= 1 && s.minutes <= 30) &&
    minutesOf(raw) <= MINUTES_MAX
}
/** Read back as if a stranger wrote them, like saved rhythms. */
export function readFlows(raw: unknown): Flow[] {
  const out: Flow[] = [], seen = new Set<string>()
  for (const item of Array.isArray(raw) ? raw : []) {
    if (out.length === FLOWS_MAX) break
    const name = typeof item?.name === 'string' ? Array.from(item.name.trim()).slice(0, 40).join('').trim() : ''
    if (!name || typeof item.key !== 'string' || !/^[a-z0-9-]{1,40}$/.test(item.key) || seen.has(item.key) || !validSteps(item.steps)) continue
    seen.add(item.key)
    out.push({ key: item.key, name, steps: item.steps.map(({ practice, minutes }: Step) => ({ practice, minutes })) })
  }
  return out
}

/** Longer sessions that come ready. Each can be tried in a few minutes first. */
export const made: readonly (Flow & { line: string })[] = [
  { key: 'slow-evening', name: 'A slow evening', line: 'Let the day go, one step at a time.', steps: [{ practice: 'long-exhale', minutes: 10 }, { practice: 'bhramari', minutes: 5 }, { practice: 'chandra-bhedi', minutes: 10 }, { practice: 'minute', minutes: 5 }] },
  { key: 'before-deep-work', name: 'Before deep work', line: 'Settle, balance, then one clear line.', steps: [{ practice: 'sama-vritti', minutes: 5 }, { practice: 'anulom-vilom', minutes: 10 }, { practice: 'resonance', minutes: 5 }] },
  { key: 'bright-morning', name: 'A bright morning', line: 'Wake slowly, and let some sun in.', steps: [{ practice: 'deep-breath', minutes: 5 }, { practice: 'surya-bhedi', minutes: 5 }, { practice: 'ujjayi', minutes: 10 }] },
  { key: 'sunday-hour', name: 'The unhurried hour', line: 'For a day with nowhere to be.', steps: [{ practice: 'deep-breath', minutes: 10 }, { practice: 'anulom-vilom', minutes: 15 }, { practice: 'resonance', minutes: 15 }, { practice: 'bhramari', minutes: 5 }, { practice: 'minute', minutes: 15 }] },
]
/** The same flow, a minute for each step. */
export const taste = (steps: readonly Step[]): Step[] => steps.map(({ practice }) => ({ practice, minutes: 1 }))

type Options = NonNullable<Parameters<typeof compilePractice>[1]>
type Built = ReturnType<typeof compilePractice>
type Phase = Built['phases'][number] & { rounds: number; next?: string; from?: number }
type Part = { start: number; end: number; sides: string[][]; voice?: (cycle: number) => string }

export function compileFlow(steps: readonly Step[], options: Options) {
  if (!validSteps(steps)) throw new RangeError('Unknown flow')
  const phases: Phase[] = [], parts: Part[] = [], built: Built[] = []
  let time = 0
  steps.forEach(({ practice, minutes }, i) => {
    const last = i === steps.length - 1
    const one = compilePractice({ ...find(practice)!, minutes }, {
      ...options, minutes, pace: undefined, variation: false, deeper: false, extra: false,
      skipOpening: i > 0 || !!options.skipOpening, closing: last ? options.closing : CHANGE,
    })
    built.push(one)
    const from = time
    for (const p of one.phases)
      phases.push({ ...p, start: p.start + from, end: p.end + from, rounds: one.cycles, ...(p.kind < 4 ? { pattern: one.pattern } : {}) })
    time = from + one.duration
    if (!last) phases[phases.length - 1]!.next = stepName(steps[i + 1]!.practice)
    parts.push({ start: from, end: time, sides: one.sides, ...('voice' in one ? { voice: one.voice } : {}) })
  })
  const natural = built.every((b) => b.mode === 'natural')
  const first = built.find((b) => b.pattern.length) ?? built[0]!
  return {
    duration: time,
    cycles: built.reduce((sum, b) => sum + b.cycles, 0),
    phases,
    parts,
    silent: built.every((b) => b.silent),
    mode: natural ? 'natural' : 'flow',
    opening: built[0]!.opening,
    guided: built.reduce((sum, b) => sum + b.guided, 0),
    sets: 1,
    pattern: first.pattern,
    sides: first.sides,
    deeper: false,
    rhythm: steps.length === 1 ? first.rhythm : steps.length + ' practices',
    dim: false,
  }
}
type Plan = ReturnType<typeof compileFlow>

/** Step Down inside a flow eases the technique being practised and leaves the ones still to come alone. */
export function easeFlow(plan: Plan, seconds: number, stepPlan: (plan: any, seconds: number) => any): Plan | null {
  const part = plan.parts.find((p) => seconds < p.end)
  if (!part) return null
  const within = plan.phases.filter((p) => p.start >= part.start && p.end <= part.end)
  const eased = stepPlan({ ...plan, phases: within, sides: part.sides, voice: part.voice }, seconds)
  if (!eased) return null
  const rounds: number = eased.cycles
  return {
    ...plan,
    pattern: eased.pattern,
    phases: [
      ...plan.phases.filter((p) => p.end <= part.start),
      ...eased.phases.map((p: Phase) => ({ ...p, rounds, ...(p.kind < 4 && !p.pattern ? { pattern: eased.pattern } : {}) })),
      ...plan.phases.filter((p) => p.start >= part.end),
    ],
  }
}
