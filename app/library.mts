import { characters, grown, rhythmIn } from './discovery.mts'
const days = [
  'Meet your breath',
  'Find your seat',
  'Soften the jaw',
  'Follow the light',
  'Try a quieter cue',
  'Pick an anchor',
  'Notice what helped',
  'Return to the motif',
  'Try a variation',
  'Compare two cues',
  'Rest between sets',
  'Follow one side or sound',
  'Practise with less guidance',
  'Choose what to keep',
  'Begin on your own',
  'Choose your setting',
  'Listen inward',
  'Pause the counting',
  'Repeat a favourite',
  'Practise in quiet',
  'Carry it forward',
]
const notes = {
  spark: [
    'Notice where a busy thought meets your next breath.',
    'Let the chair take your weight. Leave the next task for later.',
    'Give your teeth a little space as the air leaves.',
    'Follow the comet with your eyes, then soften your gaze.',
    'Turn down the sound and feel the air at your upper lip.',
    'Choose a moment after work to put your phone down.',
    'Which softened first, your forehead or your jaw?',
    'Picture the moon behind the moving comet.',
    'Keep your familiar exhale, or try the moon breath. In left, out right.',
    'Notice the difference between seeing the light and feeling the air.',
    'Let passing thoughts finish in their own time.',
    'Notice where the air feels cooler. Leave it alone.',
    'Let one idea pass without reaching for it.',
    'Keep the cue that made it easiest to let go.',
    'Before the guide begins, let a thought drift past.',
    'Find a place where you can leave a task unfinished.',
    'Listen for the soft end of an ordinary exhale.',
    'Let the breath come back without waiting for a number.',
    'Return to the jaw release or the cool air at your lip.',
    'Set aside the next decision until the practice ends.',
    'Take one easy breath before your next reply.',
  ],
  giant: [
    'Notice the first small movement of your ribs.',
    'Let your head balance lightly above your shoulders.',
    'Relax the muscles you use to smile.',
    'Watch the saffron light rise over the hills.',
    'Let a softer cue mark the start of each new breath.',
    'Choose a familiar morning action to follow with a breath.',
    'Notice whether sitting tall felt easier by the end.',
    'Picture a thin line of sunlight at the horizon.',
    'Keep your even rhythm, or try the sun breath. In right, out left.',
    'Compare the movement of your ribs with the light.',
    'Let the seat support you as you rest between rounds.',
    'Listen to the first sound you notice as you sit up.',
    'Feel your feet without looking down.',
    'Choose a posture you could return to on a slow morning.',
    'Take a moment to settle before reaching for a cue.',
    'Try a seat near a window, away from glare.',
    'Follow the gentle lift beneath your collarbones.',
    'Allow the pace to change as you become more alert.',
    'Return to the smallest movement you noticed on day one.',
    'Let the room wake up around you.',
    'Carry an easy upright posture into the next small task.',
  ],
  alchemist: [
    'Choose one point of light to return to.',
    'Feel the contact between your feet and the floor.',
    'Let the tongue rest. Notice when it starts to move.',
    'Follow one strand all the way out and back.',
    'Let one soft sound bring you back when attention wanders.',
    'Pair this pause with closing a tab or a notebook.',
    'What helped you return after a distraction?',
    'Trace the point where the threads come together.',
    'Stay with one thread or follow the breath from side to side.',
    'Try a visual cue, then feel the breath at your nose.',
    'Notice the quiet between sets without trying to fill it.',
    'Bring your attention to one side of the nose.',
    'When you lose the thread, start with the next breath.',
    'Choose the simplest cue you can follow comfortably.',
    'Begin by noticing one thing already in focus.',
    'Face a quiet corner and let the edges of the room soften.',
    'Notice a single sound without naming it.',
    'Let go of numbers. Return to the feeling of airflow.',
    'Revisit the point of light or the feeling in your feet.',
    'Follow one breath without correcting it.',
    'Choose one thing to do when you leave this seat.',
  ],
  sentinel: [
    'Notice the space across the front of your shoulders.',
    'Let your hands rest somewhere they feel supported.',
    'Allow your lips to touch without pressing them together.',
    'Picture a bell resting inside a soft circle of light.',
    'Soften your shoulders as the last sound fades.',
    'Choose a moment after a conversation to check in.',
    'Where did you feel most at ease today?',
    'Picture the stillness inside the bell.',
    'Try a quiet exhale. A soft hum is optional.',
    'Compare listening to the room with listening to yourself.',
    'Rest your voice while the breath moves on its own.',
    'Hear the faint sound of the air leaving your nose.',
    'Notice your throat without trying to change it.',
    'Choose a cue that leaves your shoulders easy.',
    'Take a moment for yourself before listening outward.',
    'Choose a spot where you feel comfortable being quiet.',
    'Listen to the sounds that are closest to you.',
    'Leave the count behind and soften your lips.',
    'Return to a supported seat or the bell image.',
    'Rest in the silence that follows an ordinary breath.',
    'Leave a little space before your next conversation.',
  ],
  architect: [
    'Find an easy rhythm that does not take effort to maintain.',
    'Feel where the weight falls evenly across your seat.',
    'Release the effort of getting the breath right.',
    'Follow the curve of an arch as it rises and falls.',
    'Notice how little guidance you need for an easy breath.',
    'Choose a break between two familiar tasks.',
    'Which part of the pattern felt least forced?',
    'Picture the space beneath the arches.',
    'Try a stretch of ordinary breathing without following counts.',
    'Compare the pace you choose with the pace you hear.',
    'Give the rest between sets your full attention.',
    'Listen for the softest part of each breath.',
    'Let the guide become less important than comfort.',
    'Keep one useful part of your routine. Leave the rest.',
    'Let your first breath set its own shape.',
    'Arrange your seat so you can stay without bracing.',
    'Notice the moment effort creeps in, then ease off.',
    'Leave the pattern open and let your breathing vary.',
    'Revisit an easy rhythm without trying to improve it.',
    'See what you notice when the cues fall away.',
    'Take the same ease into something you usually rush.',
  ],
  vessel: [
    'Notice the surface of your breath like ripples on water.',
    'Rest your hands in your lap and settle your weight.',
    'Soften the corners of your mouth.',
    'Follow the reflected star as the light changes.',
    'Listen to a quiet sound until it fades.',
    'Choose a morning or evening ritual you already enjoy.',
    'Which moment of the day suited this pause?',
    'Imagine the lake settling after a ripple.',
    'Stay with an even breath or choose an uncounted wind-down.',
    'Compare the light on the water with a movement in your ribs.',
    'Rest your hands and feel the warmth in your palms.',
    'Notice the sound of air passing through your nose.',
    'Let your own rhythm guide a few easy breaths.',
    'Keep the part of the ritual you look forward to.',
    'Settle in before turning your attention to the guide.',
    'Choose softer light and a comfortable place to return to.',
    'Notice the rhythm that was there before you began.',
    'Let the ripples settle without counting them.',
    'Return to the star or the warmth in your palms.',
    'Spend this moment with the quiet around you.',
    'Choose a small ritual to carry into tomorrow.',
  ],
}
type Mode = 'natural' | 'equal' | 'soft' | 'sides' | 'hum' | 'resonance' | 'box' | 'windDown'
  | 'triangle' | 'ratio' | 'lunar' | 'solar' | 'sound'
type Entry = {
  id: string
  title: string
  prompt: string
  minutes: number
  mode: Mode
  variation?: Mode
  day?: number
  character?: string
  symbol: string
  silent?: boolean
  tags?: string[]
  // Inhale, hold in, exhale, hold out. The first screen offers these as choices.
  paces?: number[][]
  // Holds for the first few rounds, only when a person asks for them.
  deeper?: readonly number[]
  mudra?: string
  more?: [string, string]
}
const variations: Record<string, Mode> = {
  spark: 'lunar',
  giant: 'solar',
  alchemist: 'sides',
  sentinel: 'hum',
  architect: 'natural',
  vessel: 'natural',
}
export function lesson(id: string, day: number, cycle = 1, start: readonly number[] | null = null): Entry {
  const c = characters.find((item) => item.id === id)
  if (!c || !Number.isInteger(day) || day < 1 || day > 21) throw new RangeError('Unknown invitation')
  const now = rhythmIn(c, cycle)
  const first = grown(c, start, day)
  // The first rhythm stays one tap away in every later cycle, and the full one while a matched start grows.
  const paces = (cycle > 1 ? [now.counts, c.counts] : first.join() === c.counts.join() ? [c.counts] : [first, c.counts]).map(([a, b]) => [a, 0, b, 0])
  return {
    id: 'day-' + day,
    day,
    character: id,
    title: days[day - 1]!,
    prompt: notes[c.id][day - 1]!,
    minutes: 5,
    ...(day === 18 ? { mode: 'natural' as const } : { mode: 'equal' as const, paces, deeper: now.deeper }),
    ...(day >= 9 && day !== 18 ? { variation: variations[id]! } : {}),
    symbol: c.id,
    silent: day === 20,
  }
}
export const quick: Entry[] = [
  {
    id: 'after-heat',
    title: 'After the Heat',
    minutes: 2,
    mode: 'natural',
    variation: 'soft',
    symbol: 'spark',
    prompt: 'Let your jaw loosen. If it feels easy, let the air leave a little more slowly.',
  },
  {
    id: 'three-oclock',
    title: 'Three O’Clock',
    minutes: 2,
    mode: 'equal',
    symbol: 'giant',
    prompt: 'Sit tall with both feet supported. Let the two halves of your breath feel even.',
  },
  {
    id: 'quiet-noise',
    title: 'Quiet the Noise',
    minutes: 2,
    mode: 'natural',
    variation: 'hum',
    symbol: 'sentinel',
    prompt: 'Notice one steady sound nearby. Return to it when your mind wanders.',
  },
  {
    id: 'before-speaking',
    title: 'Before I Speak',
    minutes: 3,
    mode: 'natural',
    variation: 'hum',
    symbol: 'architect',
    prompt:
      'Let your shoulders drop and your lips soften. Allow the breath to pass quietly through your nose.',
  },
  {
    id: 'lights-low',
    title: 'Lights Low',
    minutes: 4,
    mode: 'natural',
    symbol: 'vessel',
    silent: true,
    prompt: 'Settle into a comfortable position. The screen will dim. Tap it to wake.',
  },
]
export const standalone: Entry[] = [
  {
    id: 'minute',
    title: 'One quiet minute',
    minutes: 1,
    mode: 'natural',
    symbol: 'ember',
    prompt: 'Sit comfortably and let your breathing find its own rhythm.',
  },
  {
    id: 'sama-vritti',
    tags: ['Focus', 'Traditional'],
    paces: [[4, 0, 4, 0], [5, 0, 5, 0], [6, 0, 6, 0]],
    title: 'Sama Vṛtti',
    minutes: 2,
    mode: 'equal',
    mudra: 'jnana', symbol: 'architect',
    prompt:
      'Equal breathing. Breathe in gently through your nose, then let the air out for the same count.',
  },
  {
    id: 'anulom-vilom',
    tags: ['Calm', 'Traditional'],
    mudra: 'vishnu',
    title: 'Anulom Vilom',
    minutes: 2,
    mode: 'sides',
    symbol: 'alchemist',
    prompt:
      'Alternate nostrils. Gently close the right with your thumb to inhale left. Close the left with your ring finger and release the right to exhale. Inhale right, then exhale left. Skip if blocked.',
  },
  {
    id: 'bhramari',
    tags: ['Calm', 'Sleep', 'Traditional'],
    title: 'Bhrāmarī',
    minutes: 2,
    mode: 'hum',
    mudra: 'yoni', symbol: 'sentinel',
    prompt:
      'Humming bee breath. With lips softly together, hum gently as you breathe out. Stop before running out of air. Skip humming with a nose or ear infection.',
  },
  {
    id: 'long-exhale',
    tags: ['Calm', 'Sleep'],
    paces: [[3, 0, 4, 0], [3, 0, 6, 0], [4, 0, 8, 0]],
    title: 'Long exhale',
    minutes: 2,
    mode: 'soft',
    mudra: 'hridaya', symbol: 'spark',
    prompt:
      'Let the air out a little more slowly, only while comfortable. Return to your own rhythm whenever you wish.',
  },
  {
    id: 'resonance',
    tags: ['Calm', 'Focus'],
    title: 'Resonance',
    minutes: 2,
    mode: 'resonance',
    mudra: 'anjali', symbol: 'vessel',
    prompt:
      'A slower equal rhythm. Keep each breath light. Switch to your own pace if the count feels long.',
  },
  {
    id: 'box', tags: ['Focus'],
    paces: [[3, 3, 3, 3], [4, 4, 4, 4], [5, 5, 5, 5]], title: 'Sama Vṛtti · Box Breath', mudra: 'jnana', symbol: 'architect', mode: 'box', minutes: 1,
    prompt: 'Inhale, hold, exhale and pause for the same count. Keep the holds soft. Skip them if uncomfortable. Choose your own pace anytime.',
  },
  {
    id: 'wind-down', tags: ['Sleep'], title: '4-7-8 Wind-Down · Viṣama Vṛtti', mudra: 'udara', symbol: 'spark', mode: 'windDown', minutes: 1,
    prompt: 'Inhale for 4, hold for 7, exhale gently for 8. Never strain to finish a count. Choose your own pace anytime.',
  },
  {
    id: 'deep-breath', title: 'Deep yogic breath', mudra: 'udara', symbol: 'giant', mode: 'equal', minutes: 2,
    tags: ['Calm', 'Traditional'], paces: [[4, 0, 4, 0], [5, 0, 5, 0], [6, 0, 6, 0]],
    prompt: 'Belly, ribs, then collarbones. Breathe in softly from the belly upward. Let the air leave in reverse, from the top down. Keep every part of the breath easy.',
    more: ['Where to feel the breath', 'Rest a hand on your belly and notice it rise. Then feel the ribs widen to the sides. Last, sense a small lift near the collarbones. Any one of these is enough on its own.'],
  },
  {
    id: 'chandra-bhedi', title: 'Chandra Bhedī', symbol: 'vessel', mode: 'lunar', minutes: 2,
    tags: ['Calm', 'Sleep', 'Traditional'], mudra: 'vishnu',
    prompt: 'Moon breath, traditionally cooling. Always breathe in through the left nostril and out through the right. Close the other side gently each time. Skip if your nose is blocked.',
  },
  {
    id: 'surya-bhedi', title: 'Sūrya Bhedī', symbol: 'spark', mode: 'solar', minutes: 2,
    tags: ['Energy', 'Traditional'], mudra: 'vishnu',
    prompt: 'Sun breath, traditionally warming. Always breathe in through the right nostril and out through the left. Close the other side gently each time. Skip if your nose is blocked.',
  },
  {
    id: 'ujjayi', title: 'Ujjāyī', mudra: 'kali', symbol: 'architect', mode: 'equal', minutes: 2,
    tags: ['Focus', 'Energy', 'Traditional'], paces: [[4, 0, 4, 0], [4, 0, 6, 0]],
    prompt: 'Ocean breath. Narrow the back of your throat slightly, as if fogging a mirror with your lips closed. Keep the sound soft enough that only you can hear it. Let go if your throat tightens.',
  },
  {
    id: 'shitali', title: 'Śītalī', mudra: 'chin', symbol: 'giant', mode: 'equal', minutes: 2,
    tags: ['Calm', 'Traditional'], paces: [[4, 0, 4, 0], [4, 0, 6, 0]],
    prompt: 'Cooling breath through a rolled tongue. Curl the sides of your tongue and sip the air in. Close your lips and breathe out through your nose. If your tongue does not roll, try Śītkārī. Skip it in cold or dusty air.',
  },
  {
    id: 'shitkari', title: 'Śītkārī', mudra: 'chin', symbol: 'spark', mode: 'equal', minutes: 2,
    tags: ['Calm', 'Traditional'], paces: [[4, 0, 4, 0], [4, 0, 6, 0]],
    prompt: 'Cooling breath through the teeth. Rest your teeth lightly together, part your lips and draw the air in. Close your lips and breathe out through your nose. Skip it in cold air or with sensitive teeth.',
  },
  {
    id: 'nada', title: 'Nādānusandhāna', symbol: 'sentinel', mode: 'sound', minutes: 3,
    tags: ['Calm', 'Traditional'], mudra: 'chin',
    prompt: 'Sound awareness with A, U, M and Om. Chant softly as you breathe out. Feel A in the belly, U in the chest and M in the head, then let Om move through all three. Stop before you run out of air.',
    more: ['Hands for each sound', 'A, Chin Mudrā: thumb and first finger touching, palm up. U, Chinmaya Mudrā: curl the other three fingers in. M, Ādi Mudrā: thumb inside a soft fist. Om, Brahma Mudrā: both soft fists knuckle to knuckle at the navel. Or keep Chin Mudrā throughout.'],
  },
  {
    id: 'triangle', title: 'Triangle breath', mudra: 'chakra', symbol: 'alchemist', mode: 'triangle', minutes: 1,
    tags: ['Focus'],
    prompt: 'Inhale, hold and exhale for the same count. Keep the hold soft, with your throat and face relaxed. Skip the hold if it feels uncomfortable. Choose your own pace anytime.',
  },
  {
    id: 'one-one-two', title: 'One · one · two', mudra: 'hridaya', symbol: 'vessel', mode: 'ratio', minutes: 1,
    tags: ['Calm', 'Traditional'], paces: [[3, 3, 6, 0], [4, 4, 8, 0]],
    prompt: 'Exhale for twice as long as you inhale. Hold lightly between the two for the same count as the inhale. Never force the hold or the exhale. Choose your own pace anytime.',
  },
]
const counts: Record<Mode, number[]> = {
  natural: [],
  soft: [3, 0, 4, 0],
  equal: [4, 0, 4, 0],
  hum: [4, 0, 6, 0],
  sides: [4, 0, 4, 0],
  resonance: [5.5, 0, 5.5, 0],
  box: [4, 4, 4, 4],
  windDown: [4, 7, 8, 0],
  triangle: [4, 4, 4, 0],
  ratio: [3, 3, 6, 0],
  lunar: [4, 0, 6, 0],
  solar: [4, 0, 6, 0],
  sound: [4, 0, 6, 0],
}
const openings: Partial<Record<Mode, string>> = {
  hum: 'Soft hum',
  sides: 'Alternate sides',
  lunar: 'In left, out right',
  solar: 'In right, out left',
  sound: 'A · U · M · Om',
}
export function timing(pattern: number[]) {
  return pattern[1] || pattern[3]
    ? pattern.filter(Boolean).join(' · ')
    : pattern[0] + 's in · ' + pattern[2] + 's out'
}
export const describeRhythm = (mode: Mode, pattern: number[]) =>
  mode === 'natural' ? 'Natural breathing' : [openings[mode], timing(pattern)].filter(Boolean).join(' · ')
export const modes = Object.fromEntries(
  (Object.keys(counts) as Mode[]).map((mode) => [mode, describeRhythm(mode, counts[mode])]),
) as Record<Mode, string>
// The usual pace comes first when nobody has chosen another.
export const usualPace = (item: Entry) => item.day ? 0 :
  Math.max(0, (item.paces ?? []).findIndex((p) => p.join() === counts[item.mode].join()))
// Pairs of nostrils for each breath in a cycle.
const nostrils: Partial<Record<Mode, string[][]>> = {
  sides: [['left', 'right'], ['right', 'left']],
  lunar: [['left', 'right']],
  solar: [['right', 'left']],
}
// Four rounds of each sound, then Om for the rest.
const chant = (cycle: number) => ['A', 'U', 'M', 'Om'][Math.min(3, Math.floor((cycle - 1) / 4))]!
type Options = {
  minutes?: number
  paced?: boolean
  quiet?: boolean
  variation?: boolean
  extra?: boolean
  skipOpening?: boolean
  settle?: unknown
  closing?: unknown
  pace?: unknown
  deeper?: boolean
  holdFree?: boolean
}
type Phase = {
  start: number
  end: number
  cycle: number
  kind: number
  hum: boolean
  nostril: string
  cue: string
  sound?: string
  pattern?: readonly number[]
}
const chosen = (value: unknown, min: number, max: number, usual: number) =>
  typeof value === 'number' && Number.isInteger(value) && value >= min && value <= max ? value : usual
const PAUSE = 10
const DEEP_ROUNDS = 4
const length = (pattern: readonly number[]) => pattern.reduce((a, b) => a + b, 0)
export function compilePractice(item: Entry, options: Options) {
  const minutes =
    item.day
      ? [1, 5, 12, 20].includes(options.minutes ?? 0) ? options.minutes! : item.minutes
      : item.tags ? chosen(options.minutes, 1, 30, item.minutes) : item.minutes
  const duration = minutes * 60
  const silent = !!(item.silent || options.quiet)
  let mode = options.variation && item.variation ? item.variation : item.mode
  if (!options.paced || (silent && (mode === 'hum' || mode === 'sound'))) mode = 'natural'
  const phases: Phase[] = []
  let time = 0,
    cycles = 0
  function add(seconds: number, cue: string, kind = 4, nostril = '', own?: readonly number[]) {
    if (seconds <= 0) return
    phases.push({
      start: time,
      end: time + seconds,
      cycle: cycles,
      kind,
      cue,
      nostril,
      hum: mode === 'hum' && kind === 2,
      ...(own ? { pattern: own } : {}),
      ...(mode === 'sound' ? { sound: kind === 2 ? chant(cycles) : '' } : {}),
    })
    time += seconds
  }
  const paces = mode === item.mode && item.paces ? item.paces : [counts[mode]]
  const picked = paces[chosen(options.pace, 0, paces.length - 1, usualPace(item))] ?? paces[0]!
  const pattern = options.holdFree && picked.length ? [picked[0]!, 0, picked[2]!, 0] : picked
  const sides = nostrils[mode] ?? [['', '']]
  const span = length(pattern) * sides.length
  const settle = chosen(options.settle, 0, 15, minutes >= 12 ? 8 : 5)
  const opening = options.skipOpening ? 0 : span ? settle : Math.min(3, settle)
  const closing = chosen(options.closing, 5, 20, minutes >= 4 ? 10 : 5)
  // Long lessons always pause at least once, so nobody follows a count for twelve minutes.
  const sets = !span || minutes < 12 ? 1 : minutes < 20 ? (options.extra ? 3 : 2) : options.extra ? 5 : 3
  // Fill the time with whole cycles. The part of a cycle left over joins the closing rest.
  const room = duration - opening - closing - PAUSE * (sets - 1)
  const deep = options.deeper && !options.holdFree && mode === item.mode && span ? item.deeper : undefined
  const deepRounds = deep ? Math.min(DEEP_ROUNDS, Math.floor(room / length(deep))) : 0
  const deepTime = deep ? deepRounds * length(deep) : 0
  const total = span ? Math.floor((room - deepTime) / span) : 0
  add(opening, 'Settle')
  for (let round = 0; round < deepRounds; round++) {
    cycles++
    deep!.forEach((seconds, kind) => add(seconds, '', kind, '', deep))
  }
  for (let set = 0; set < sets; set++) {
    if (set) add(PAUSE, 'Rest')
    const rounds = Math.floor(total / sets) + (set < total % sets ? 1 : 0)
    for (let round = 0; round < rounds; round++) {
      cycles++
      for (const pair of sides)
        pattern.forEach((seconds, kind) => add(seconds, '', kind, pair[kind >> 1]))
    }
  }
  const guided = span * total + deepTime
  if (!span) add(duration - time - closing, 'Breathe')
  add(duration - time, 'Rest')
  return {
    duration,
    cycles,
    phases,
    silent,
    mode,
    opening,
    guided,
    sets,
    pattern,
    sides,
    deeper: deepRounds > 0,
    rhythm: [
      ...(deepRounds ? [timing([...deep!]) + ' for ' + deepRounds + ' rounds'] : []),
      ...(total || !deepRounds ? [describeRhythm(mode, pattern)] : []),
    ].join(', then '),
    ...(mode === 'sound' ? { voice: chant } : {}),
    dim: item.id === 'lights-low',
  }
}

// The most viewed free lesson found for each practice on 30 December 2026, passing over titles that
// promise cures. The app only opens them on request, in YouTube or a browser.
const lessons = {
  'sama-vritti': '8ZfD7T1_Kp0',
  'anulom-vilom': 'H7g1BMalpdw',
  bhramari: 'WyRz90jMf1w',
  'long-exhale': '5iGkLaJHogk',
  resonance: 'dGJkzyKHKUE',
  box: 'tEmt1Znux58',
  'wind-down': 'YRPh_GaiL8s',
  'deep-breath': 'efeuMR8VsnU',
  'chandra-bhedi': 'VVTSPDATzlk',
  'surya-bhedi': 'uzqO8OkwSZ4',
  ujjayi: 'btf6MEepS3c',
  shitali: 'Kqa3l49jij8',
  shitkari: 'CxMjfBYvVCk',
  nada: 'nBFyrKYI6TU',
  triangle: 'CJJIEkcS1oE',
  'one-one-two': '9-A7zWwTWfQ',
} as const
export const handVideos = {
  vishnu: 'j5maz1Kgo-s',
  yoni: 'GX-isLAnUxY',
  chin: 'Tg-J8gNGHzU',
  jnana: 'EIyN8zDLHWw',
  kali: 'uSejMl2dD0s',
  anjali: 'gmWrbhKbB60',
  hridaya: '2-WMJpoi8Qo',
  udara: '7Ep5mKuRmAA',
  chakra: 'tfWKL_DCG28',
}
const byMode: Partial<Record<Mode, keyof typeof lessons>> = {
  sides: 'anulom-vilom', lunar: 'chandra-bhedi', solar: 'surya-bhedi', hum: 'bhramari', sound: 'nada',
  resonance: 'resonance', box: 'box', windDown: 'wind-down', triangle: 'triangle', ratio: 'one-one-two', soft: 'long-exhale',
}
// Lessons and short breaks borrow the video of the technique they use. Natural breathing needs none.
export function videoFor(item: Entry): string {
  const own = Object.entries(lessons).find(([id]) => id === item.id)
  if (own) return own[1]
  const named = byMode[item.mode]
  if (named) return lessons[named]
  const [inhale, , exhale] = item.paces?.[0] || []
  if (!inhale || !exhale) return ''
  return lessons[exhale > inhale ? 'long-exhale' : inhale === 5.5 ? 'resonance' : 'sama-vritti']
}
