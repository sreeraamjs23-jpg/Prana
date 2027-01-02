/*
 * Everything the app can sound like, as plain numbers. The page and the phone's own player
 * (Bed.java) read the same recipe, so a session keeps its sound when the screen goes dark.
 */
declare const __CLIPS__: Record<string, number> | undefined

// Sa, the note a character rests on. Bowls and chimes are tuned to it as well.
const tonics: Record<string, number> = { spark: 146.83, giant: 164.81, alchemist: 155.56, sentinel: 110, architect: 130.81, vessel: 123.47 }
export const OM = 136.1
export const tonic = (character?: string | null) => tonics[character ?? ''] ?? OM
/** Inhale, hold, exhale and pause as Pa, high Sa, Sa and low Pa. They always agree with the drone. */
export const pitches = (sa: number) => [sa * 3, sa * 4, sa * 2, sa * 1.5]

/** pitch, level, side, period, offset, decay, attack. A period of 0 is a steady tone. */
type Tone = [number, number, number, number, number, number, number]
/** low cut, high cut, level, side, swell period, swell depth, swell offset, grains a second (0 is steady). */
type Air = [number, number, number, number, number, number, number, number]
type Recipe = { tones: Tone[]; airs: Air[] }
// A loop is long enough not to be noticed. Every pitch and swell fits it a whole number of times.
export const LOOP = 12
export const LOOP_RATE = 22050

const string = (hz: number, offset: number, side: number, level = 1): Tone[] =>
  // The upper harmonics open a moment later. That is the shimmer of a tanpura's curved bridge.
  [0.5, 0.85, 1, 0.8, 0.62, 0.5, 0.38, 0.28].map((k, i) => [hz * (i + 1), k * level, side * (i % 2 ? 1 : 0.4), 6, offset, 2.6 / (1 + i * 0.14), 0.03 + i * 0.05])
const steady = (hz: number, level: number, side = 0): Tone => [hz, level, side, 0, 0, 0, 0]
const pair = (low: number, high: number, level = 1, period = 0, depth = 0, offset = 0, grains = 0): Air[] =>
  [-0.7, 0.7].map((side, i) => [low, high, level, side, period, depth, offset + i * 0.08, grains])

type Bed = { name: string; depth: number; make: (sa: number) => Recipe }
/** Depth says how far a sound settles when the breath goes out. */
export const beds: Record<string, Bed> = {
  tanpura: { name: 'Tanpura', depth: 0.62, make: (sa) => ({
    tones: [...string(sa * 1.5, 0, -0.5, 0.8), ...string(sa * 2, 1.5, 0.3), ...string(sa * 2 + 1 / LOOP, 3, -0.3), ...string(sa, 4.5, 0.5, 0.9)], airs: [] }) },
  om: { name: 'Om drone', depth: 0.62, make: () => ({
    tones: [steady(OM, 1, -0.2), steady(OM + 0.25, 0.7, 0.2), steady(OM * 2, 0.6, 0.3), steady(OM * 2 + 0.5, 0.35, -0.3), steady(OM * 3, 0.3), steady(OM * 4, 0.16, 0.4), steady(OM * 5, 0.08, -0.4)], airs: [] }) },
  night: { name: 'Deep night', depth: 0.45, make: (sa) => ({
    tones: [steady(sa / 2, 1), steady(sa * 0.75, 0.55, -0.4), steady(sa, 0.4, 0.4), steady(sa + 0.17, 0.3, -0.4)], airs: pair(40, 260, 0.5, 12, 0.5) }) },
  brown: { name: 'Brown noise', depth: 0.25, make: () => ({ tones: [], airs: pair(30, 180) }) },
  pink: { name: 'Pink noise', depth: 0.25, make: () => ({ tones: [], airs: [...pair(30, 250), ...pair(250, 1600, 0.45), ...pair(1600, 7000, 0.2)] }) },
  white: { name: 'White noise', depth: 0.25, make: () => ({ tones: [], airs: pair(150, 5200) }) },
  rain: { name: 'Warm rain', depth: 0.22, make: () => ({ tones: [], airs: [...pair(350, 3200, 0.7, 12, 0.2), ...pair(900, 4200, 0.9, 0, 0, 0, 55)] }) },
  leaves: { name: 'Rain on leaves', depth: 0.22, make: () => ({ tones: [], airs: [...pair(700, 5000, 0.3, 6, 0.35), ...pair(500, 2600, 1, 0, 0, 0, 24)] }) },
  ocean: { name: 'Ocean waves', depth: 0.4, make: () => ({ tones: [], airs: [...pair(40, 420, 0.8, 12, 0.8), ...pair(400, 3000, 0.45, 12, 0.95, 0.06)] }) },
  wind: { name: 'Mountain wind', depth: 0.3, make: () => ({ tones: [], airs: [...pair(180, 620, 1, 12, 0.7), ...pair(500, 1100, 0.35, 4, 0.8, 0.3)] }) },
  river: { name: 'River stream', depth: 0.22, make: () => ({ tones: [], airs: [...pair(250, 1500, 0.7, 4, 0.25), ...pair(900, 2800, 0.6, 1.5, 0.45, 0.4), ...pair(300, 1300, 0.7, 0, 0, 0, 16)] }) },
  hearth: { name: 'Hearth', depth: 0.2, make: () => ({ tones: [], airs: [...pair(40, 240, 0.6, 3, 0.3), ...pair(700, 4500, 0.3, 0, 0, 0, 5)] }) },
  forest: { name: 'Forest air', depth: 0.25, make: (sa) => ({
    tones: [[sa * 16, 0.05, -0.6, 12, 2, 0.18, 0.05], [sa * 18, 0.05, -0.6, 12, 2.4, 0.16, 0.05], [sa * 15, 0.04, 0.7, 12, 7.6, 0.2, 0.06]], airs: [...pair(300, 1500, 0.6, 6, 0.6), ...pair(1500, 5000, 0.12, 4, 0.7, 0.2)] }) },
}
// What suits each practice when nobody has chosen. A character keeps its own small world under the
// tanpura, and a path or a technique brings the one that fits it better.
const worlds: Record<string, string[]> = {
  spark: ['tanpura', 'hearth'], giant: ['tanpura', 'forest'], alchemist: ['tanpura', 'river'],
  sentinel: ['tanpura', 'rain'], architect: ['tanpura', 'wind'], vessel: ['tanpura', 'ocean'],
  sleep: ['night', 'rain'], focus: ['tanpura', 'brown'], pressure: ['tanpura', 'ocean'],
}
export type Moment = { character?: string | null; path?: string; mode?: string; tags?: readonly string[] }
export function suited({ character, path, mode, tags }: Moment): string[] {
  // A person making their own sound needs a clear note and nothing else.
  if (mode === 'hum') return ['tanpura']
  if (mode === 'sound') return ['om']
  const key = [path, tags?.includes('Sleep') ? 'sleep' : tags?.includes('Focus') ? 'focus' : '', character].find((id) => id && Object.prototype.hasOwnProperty.call(worlds, id))
  return key ? worlds[key]! : ['tanpura']
}
const number = (n: number) => String(Number(n.toFixed(4)))
/** One line of text that both players understand. Null when there is no such sound. */
export function recipe(id: string, sa: number): string | null {
  const bed = Object.keys(beds).includes(id) ? beds[id]! : null
  if (!bed) return null
  const { tones, airs } = bed.make(sa)
  // The loop closes without a click because each pitch completes a whole number of turns.
  const fit = (n: number) => Math.round(n * LOOP) / LOOP
  return [...tones.map(([hz, ...rest]) => 'p' + [fit(hz), ...rest].map(number).join()), ...airs.map((a) => 'a' + a.map(number).join())].join(';')
}
/** How far the breath has opened the sound, from the resting floor to 1. A hold is the quietest place. */
export const opening = (kind: number, depth: number) => kind === 0 ? 1 : kind === 4 ? 1 - depth * 0.45 : 1 - depth
/** The deepest movement among the chosen sounds. */
export const depthOf = (ids: string[]) => Math.max(0, ...ids.map((id) => beds[id]?.depth ?? 0))

/** Draws one loop as left and right samples. Bed.java repeats this step for step. */
export function* drawing(text: string, rate = LOOP_RATE): Generator<undefined, [Float32Array, Float32Array]> {
  const frames = LOOP * rate, left = new Float32Array(frames), right = new Float32Array(frames)
  let seed = 7
  const chance = () => (seed = (Math.imul(seed, 1664525) + 1013904223) | 0) / 2147483648
  for (const layer of text.split(';')) {
    const v = layer.slice(1).split(',').map(Number)
    const side = ((v[layer[0] === 'p' ? 2 : 3]! + 1) * Math.PI) / 4
    const toLeft = Math.cos(side), toRight = Math.sin(side)
    if (layer[0] === 'p') {
      const [hz, level, , period, offset, decay, attack] = v as Tone
      // A resonator draws a sine with two multiplications, which old phones need.
      const turn = (2 * Math.PI * hz) / rate, twice = 2 * Math.cos(turn)
      let a = 0, b = -Math.sin(turn), envelope = 0
      const span = period * rate, fall = period ? Math.exp(-1 / (decay * rate)) : 1
      let at = period ? (frames - Math.round(offset * rate)) % span : 0
      for (let i = 0; i < frames; i++) {
        // Several short steps instead of one long one, so the guide never stutters.
        if (i % 66150 === 66149) yield
        let gain = level
        if (period) {
          envelope = at === 0 || i === 0 ? Math.exp(-at / (decay * rate)) : envelope * fall
          gain *= envelope * Math.min(1, at / (attack * rate)) * (1 - at / span)
          if (++at >= span) at = 0
        }
        left[i] = left[i]! + a * gain * toLeft
        right[i] = right[i]! + a * gain * toRight
        const next = twice * a - b
        b = a
        a = next
      }
    } else {
      const [low, high, level, , period, depth, offset, grains] = v as Air
      const open = 1 - Math.exp((-2 * Math.PI * high) / rate), shut = 1 - Math.exp((-2 * Math.PI * low) / rate)
      // A little more than one loop, so that the end can melt into the beginning.
      const over = Math.round(rate / 2), air = new Float32Array(frames + over)
      const odds = grains / rate
      let one = 0, two = 0, floor = 0, sum = 0
      for (let i = 0; i < air.length; i++) {
        let x = chance()
        if (grains) x = Math.abs(x) < odds ? chance() * 30 : 0
        one += open * (x - one)
        two += open * (one - two)
        floor += shut * (two - floor)
        const y = two - floor
        air[i] = y
        sum += y * y
      }
      // Every layer starts at the same loudness, whatever its colour.
      const even = level / Math.sqrt(sum / air.length || 1)
      for (let i = 0; i < frames; i++) {
        let y = air[i]!
        if (i < over) y = y * Math.sqrt(i / over) + air[frames + i]! * Math.sqrt(1 - i / over)
        // Drops and crackles are rounded, or one of them would hush all the rest.
        if (grains) y = Math.tanh((y * even) / level / 4) * 4 * level / even
        const swell = period ? 1 - depth * (0.5 - 0.5 * Math.cos(2 * Math.PI * (i / rate / period + offset))) : 1
        left[i] = left[i]! + y * even * swell * toLeft
        right[i] = right[i]! + y * even * swell * toRight
      }
    }
    yield
  }
  let peak = 0, sum = 0
  for (let i = 0; i < frames; i++) {
    peak = Math.max(peak, Math.abs(left[i]!), Math.abs(right[i]!))
    sum += left[i]! * left[i]! + right[i]! * right[i]!
  }
  // Every background is equally loud, and none may peak above half.
  const scale = peak ? Math.min(0.5 / peak, 0.07 / Math.sqrt(sum / frames / 2)) : 0
  for (let i = 0; i < frames; i++) {
    left[i] = left[i]! * scale
    right[i] = right[i]! * scale
  }
  return [left, right]
}

// ——— The breath itself ———

/*
 * Air moving, shaped from noise by a few bands. Nothing is stretched or looped: a breath is drawn for
 * exactly the seconds it has. The bands and their balance were measured on reference breaths.
 */
/** pitch, level, and how much faster than the airflow this band fades. Hiss leaves before warmth does. */
type Band = [number, number, number]
type Breath = { glide: [number, number]; flow: number[]; bands: Band[] }
export const breaths: { in: Breath; out: Breath } = {
  // Through the nose: bright, cool and rising.
  in: { glide: [0.9, 1.1], flow: [0, 0.4, 0.72, 0.88, 0.97, 1, 1, 0.95, 0.84, 0.56, 0],
    bands: [[300, 0.19, 0.8], [560, 0.105, 0.9], [1600, 0.046, 1.2], [2700, 0.058, 1.4], [4300, 0.106, 1.4], [6600, 0.014, 1.5]] },
  // Through soft lips: warm, falling, and darker as it empties.
  out: { glide: [1.1, 0.85], flow: [0, 0.85, 1, 0.94, 0.84, 0.72, 0.6, 0.47, 0.34, 0.19, 0],
    bands: [[560, 0.26, 0.9], [950, 0.17, 1], [1600, 0.044, 1.2], [4300, 0.014, 1.7]] },
}
/** Width of every band, as the Q of a band-pass filter. */
export const AIR_Q = 1.5
/** The last moment of each breath is still, so that one never leans on the next. */
export const AIR_SPAN = 0.97
/** What is left of the breath while a word is spoken over it. */
export const HUSHED = 0.3
/** Airflow from 0 to 1 at a point of the breath, also from 0 to 1. */
export function airflow({ flow }: Breath, at: number) {
  const x = Math.min(1, Math.max(0, at / AIR_SPAN)) * (flow.length - 1), i = Math.min(flow.length - 2, Math.floor(x))
  return flow[i]! + (flow[i + 1]! - flow[i]!) * (x - i)
}
/** Both breaths as one line of text for the phone's own player (Air.java). */
export const airs = () => [breaths.in, breaths.out].map(({ glide, flow, bands }) => [glide, flow, ...bands].map((part) => part.join()).join(';')).join('/')
type Step = { kind: number; cycle?: number; cue?: string; nostril?: string; hum?: boolean; sound?: string }
/** Which breath a phase carries. A hold is silent, and a hum or a chant is the person's own sound. */
export const airOf = (step: Step) => step.kind === 0 ? 'in' : step.kind === 2 && !step.hum && !step.sound ? 'out' : null

// ——— Words and recordings ———

/** Seconds of sound in an Ogg Opus file: the last position it names, less the samples a player skips. */
export function opusSeconds(bytes: Uint8Array) {
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength)
  const is = (at: number, word: string) => [...word].every((c, i) => bytes[at + i] === c.charCodeAt(0))
  let head = 0, last = bytes.length - 14
  while (head < last && !is(head, 'OpusHead')) head++
  while (last > 0 && !is(last, 'OggS')) last--
  if (last <= 0 || head >= last) throw new Error('Not an Ogg Opus recording')
  return Number(((Number(view.getBigUint64(last + 6, true)) - view.getUint16(head + 10, true)) / 48000).toFixed(2))
}

/** Recordings that were in the assets folder when the app was built. */
export const lengths: Readonly<Record<string, number>> = typeof __CLIPS__ === 'undefined' ? {} : __CLIPS__
export const clips: readonly string[] = Object.keys(lengths)
/** When the last word ends. Each recording falls silent a fifth of a second before its file does. */
export const ends = (file: string, all = lengths) => Math.max(0, (all[file] ?? 0) - 0.2)
/** The line itself if its words end inside these seconds, else a shorter one of the same kind, else nothing. */
export function fitting(file: string | null, seconds: number, all = lengths) {
  if (!file || ends(file, all) <= seconds) return file
  const family = /^voice\/(inhale|exhale|hum)_/.exec(file)?.[0]
  return family ? Object.keys(all).filter((f) => f.startsWith(family) && ends(f, all) <= seconds).sort()[0] ?? null : null
}
export const chants = { bowl: 'sounds/bowl.opus', om: 'sounds/chants/om_single.opus', three: 'sounds/chants/om_triple.opus', peace: 'sounds/chants/shanti_close.opus' }
export const voices = { off: 'Off', edges: 'Start and end', fade: 'Two rounds', every: 'Every breath' }
export const traditions = { calm: 'Calm', yogic: 'Patañjali', self: 'Gītā', pure: 'No words' }
/** Our own short paraphrases, spoken or shown once before the first breath. See docs/VOICE_SCRIPT.md. */
export const thoughts: Record<string, string[]> = {
  calm: ['There is nothing to fix right now.', 'You have time for this one breath.', 'Let this moment be enough.', 'Wherever you are is a fine place to begin.'],
  yogic: ['Let your seat be steady, and let it be sweet.', 'The mind grows quiet as the breath leaves.', 'Pūraka, the breath in. Rechaka, the breath out.', 'Kumbhaka, the quiet between. Only if it is easy.'],
  self: ['When the mind wanders, bring it home kindly.', 'Be your own friend in this breath.', 'Rivers pour in. The sea stays full and still.', 'Thoughts come and go. You are the one watching.'],
  pure: [],
}
export type Guide = { voice: string; tradition: string }
export function thought({ voice, tradition }: Guide, turn: number) {
  const lines = voice === 'off' ? [] : thoughts[tradition] ?? []
  const n = lines.length ? Math.abs(Math.trunc(turn)) % lines.length : 0
  return lines.length ? { text: lines[n]!, clip: `voice/${tradition}_${n + 1}.opus` } : null
}
/** Day by day, a path speaks its own line. Until one is recorded, a settling line stands in and the words are shown. */
export function daily(name: string, day: number, prompt: string, { voice, tradition }: Guide) {
  if (voice === 'off' || tradition !== 'calm') return null
  const clip = [`voice/${name}_${day}.opus`, ...(day === 1 ? [`voice/open_${name}.opus`] : [])].find((file) => clips.includes(file))
  return { text: prompt, clip: clip ?? `voice/settle_${(day % 4) + 1}.opus`, shown: true }
}
/** The spoken line for one phase, or null when the voice has stepped back. */
export function line(step: Step, { voice, tradition }: Guide, closing = 0, rounds = 0, turn = 0): string | null {
  if (voice === 'off' || tradition === 'pure') return null
  if (step.kind === 4) {
    // The closing rest names what the screen says. Closing is the length of the whole practice.
    if (closing) return closing >= 300 ? 'voice/palm_close.opus' : `voice/close_${[2, 1, 3][Math.abs(Math.trunc(turn)) % 3]}.opus`
    return step.cue === 'Rest' ? 'voice/rest_1.opus' : null
  }
  // A hold is silent. The screen and a touch name it.
  if (step.kind === 1 || step.kind === 3) return null
  const round = step.cycle ?? 1
  // The voice says when it steps back. It returns once, on the long breath before the last round.
  if (voice !== 'edges' && step.kind === 0 && !step.nostril) {
    if (voice === 'fade' && round === 3 && rounds >= 6) return 'voice/fade_1.opus'
  }
  if (voice !== 'edges' && step.kind === 2 && !step.nostril && rounds >= 6 && round === rounds - 1) return 'voice/last_1.opus'
  if (voice === 'edges' || (voice === 'fade' && round > 2)) return null
  const pick = (name: string, n: number) => `voice/${name}_${((round - 1) % n) + 1}.opus`
  if (step.nostril && (step.kind === 0 || step.kind === 2)) return `voice/${step.nostril}_${step.kind === 0 ? 'in' : 'out'}.opus`
  if (step.sound && step.kind === 2) return 'voice/sound_1.opus'
  if (step.hum && step.kind === 2) return pick('hum', 2)
  return step.kind === 0 ? pick('inhale', 4) : pick('exhale', 4)
}
/** Every bundled recording that somebody else made. Mirrored in sounds/LICENSES.md. */
export const credits = [
  { file: 'sounds/bowl.opus', title: 'Big Singing Bowl', author: 'Garuda1982', url: 'https://freesound.org/people/Garuda1982/sounds/116315/', license: 'CC0 1.0' },
  { file: 'sounds/chants/om_single.opus', title: 'OM MANTRA 2.wav', author: 'Ashishprajapati', url: 'https://freesound.org/people/Ashishprajapati/sounds/511613/', license: 'CC0 1.0' },
]
