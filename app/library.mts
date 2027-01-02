import { characters, grown, rhythmIn } from './discovery.mts'
import { pathOf } from './paths.mts'
const days = [
  'Meet your breath',
  'Find your seat',
  'Let the day loosen',
  'Follow the light',
  'Turn the world down',
  'Choose your moment',
  'See what helped',
  'Come back to it',
  'Try another way',
  'Look, then feel',
  'Enjoy the rest',
  'Listen closely',
  'Need a little less',
  'Keep what you love',
  'Begin on your own',
  'Make a place for it',
  'Listen inward',
  'Stop counting',
  'Return to a favourite',
  'Sit in silence',
  'Carry it with you',
]
// Six voices, 4 to 10 words a line, and no anatomy. Agni is brief and bright. Sūrya is warm and
// encouraging. Ekāgra offers one thing at a time. Śānti is soft and slow. Dhairya is plain and
// steady. Ojas speaks in water and small rituals. Day 9 offers the variation and day 20 is silent.
const notes = {
  spark: [
    'Hello, breath. Good to meet you.',
    'Sit down. Put everything down.',
    'Drop it all. Just breathe out.',
    'Catch the light. Ride it home.',
    'Sound down. Breath up.',
    'After work. Phone down. Breathe.',
    'What felt lightest this week?',
    'Same flame. Softer glow.',
    'Running hot? Try the moon breath.',
    'Watch it glow. Then feel it.',
    'Done for now. Enjoy this bit.',
    'Shh. Hear that? You, breathing.',
    'Less help today. You know how.',
    'Keep the bit you loved.',
    'You go first. I’ll follow.',
    'Pick a spot. Make it yours.',
    'Go quiet. What’s glowing in there?',
    'No numbers. Just you.',
    'Your favourite again? Go on.',
    'No words today. Just warmth.',
    'One breath. Then answer them.',
  ],
  giant: [
    'Every sunrise starts small. So does this breath.',
    'Sit tall and easy, like a hill at dawn.',
    'Let your face feel the sun, even indoors.',
    'Watch the gold light climb over the hills.',
    'Let the quiet warm you up slowly.',
    'Tie this breath to your first cup of tea.',
    'Look how much light one week let in.',
    'Come back to that first line of gold.',
    'Stay with your rhythm, or try the sun breath.',
    'See the light. Now feel its warmth inside.',
    'Rest here, like a hill in the sunshine.',
    'Listen for the first friendly sound around you.',
    'You know the way up this hill now.',
    'Keep whatever made the day feel brighter.',
    'Take your time. The sun always does.',
    'Find a seat where the daylight reaches you.',
    'Feel each breath in, like a slow sunrise.',
    'The sun never counts. Breathe when you’re ready.',
    'Go back to the day that felt warmest.',
    'Let the world wake up around you, quietly.',
    'Take this warmth into the next small thing.',
  ],
  alchemist: [
    'One breath. One light. Nothing else yet.',
    'Sit down, and let one thing matter.',
    'Put the other thoughts down for a minute.',
    'Follow one thread, all the way out and back.',
    'Lost your place? The soft sound brings you back.',
    'Close one tab. Take one breath.',
    'What brought you back when you wandered?',
    'Every thread meets in the middle. Rest there.',
    'Keep one thread, or weave from side to side.',
    'First look at the light. Then feel the air.',
    'Between rounds, there is nothing to finish.',
    'Find one quiet sound and stay beside it.',
    'Wandered off? Good. Begin again from here.',
    'Keep the simplest thing that worked.',
    'Choose your thread before the light begins.',
    'Face a calm corner. Let the rest blur.',
    'Hear one sound without giving it a name.',
    'Let the numbers go. Keep the thread.',
    'Return to the one day you’d repeat.',
    'One breath, just as it is.',
    'Stand up with one clear next step.',
  ],
  sentinel: [
    'Come in softly. There is nothing you need to do.',
    'Let yourself be held by the chair for a while.',
    'You can put down what you carried for others.',
    'Let the light come to you, slowly, like evening.',
    'As the sound fades, let a little worry fade too.',
    'After a long talk, come and sit here with yourself.',
    'Think gently of the moment you felt most at ease.',
    'Inside the bell, it is always quiet. Rest there.',
    'If you like, let the breath out become a hum.',
    'Listen to the room, and then listen to yourself.',
    'Rest now, slowly, as though someone else is keeping watch.',
    'Hear your own breath leave, as soft as a whisper.',
    'You need less from me now, and that is lovely.',
    'Keep the part that felt like kindness, and stay there.',
    'Take this little while for yourself, before anyone else.',
    'Find the place at home where you feel most safe.',
    'Let the nearest sound arrive, and let it leave again.',
    'Let the counting go quiet, and breathe however you wish.',
    'Go back to the stillness you liked best, and stay.',
    'Let this silence sit beside you, like an old friend.',
    'Leave a little quiet before the next person you meet.',
  ],
  architect: [
    'Nothing to get right. Just begin.',
    'The ground is holding you. Let it.',
    'You can stop trying so hard now.',
    'Follow the arch up. Follow it down.',
    'You need very little. A breath is enough.',
    'Finish one task. Stop here before the next.',
    'Which breath asked the least of you?',
    'Stand under the arches. There is room here.',
    'Keep the pattern, or put it down today.',
    'Watch the pace. Then trust your own.',
    'Rest is part of the work.',
    'Find the quietest part of each breath.',
    'Lean on the guide a little less.',
    'Keep what holds you up. Leave the rest.',
    'Begin without me. You know the way.',
    'Build a small corner for stillness.',
    'When it feels like effort, do less.',
    'No pattern today. You are still held.',
    'Return to an easy day. Improve nothing.',
    'Everything falls quiet. You are still steady.',
    'Take this ease somewhere you usually rush.',
  ],
  vessel: [
    'Your breath moves like ripples on still water.',
    'Settle slowly, like a boat coming to rest.',
    'Let the day slide off you like rain.',
    'Watch a star float on the dark water.',
    'Let the last sound sink slowly out of reach.',
    'Place this beside something you already love doing.',
    'When did this pause feel most like yours?',
    'The ripple passes. The lake is still there.',
    'Flow with the count, or drift without it.',
    'See the light on water. Feel it in you.',
    'Rest, and feel the warmth in your hands.',
    'Hear your breath, like a tide at night.',
    'Let the current carry you a little today.',
    'Keep the part you look forward to.',
    'Drift in first. Follow the light later.',
    'Soften the lights. Make this corner yours.',
    'This slow rhythm was here before you noticed.',
    'Nobody counts the waves. Breathe as they do.',
    'Float back to the day you loved most.',
    'Let the quiet rise around you like water.',
    'Pour a little of this calm into tomorrow.',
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
  path?: string
  // The first time a path meets a technique, its instructions come before Begin.
  teach?: boolean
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
    // Day 9 is where the spoken line offers another way to breathe, so the choice is on the screen too.
    ...(day === 9 && cycle === 1 && variations[id] !== 'natural' ? { teach: true } : {}),
    symbol: c.id,
    silent: day === 20,
  }
}
/** One day of a chosen path. It keeps the character's portrait and voice. */
export function pathLesson(path: string, character: string, day: number): Entry {
  const way = pathOf(path), c = characters.find((item) => item.id === character)
  const row = way?.days[day - 1]
  if (!way || !c || !row) throw new RangeError('Unknown invitation')
  const [title, prompt, mode, own] = row
  return {
    id: 'day-' + day,
    day,
    path: way.id,
    character: c.id,
    title,
    prompt,
    minutes: 5,
    mode,
    ...(own ? { paces: [[own[0], 0, own[1], 0]] } : {}),
    ...(hands[mode] ? { mudra: hands[mode]! } : {}),
    teach: ['sides', 'lunar', 'hum'].includes(mode) && way.days.findIndex((d) => d[2] === mode) === day - 1,
    symbol: c.id,
  }
}
const hands: Partial<Record<Mode, string>> = { sides: 'vishnu', lunar: 'vishnu', hum: 'yoni' }
export const quick: Entry[] = [
  {
    id: 'after-heat',
    title: 'After the Heat',
    minutes: 2,
    mode: 'natural',
    variation: 'soft',
    symbol: 'spark',
    prompt: 'Let the heat leave with your breath. There is no hurry to feel better.',
  },
  {
    id: 'three-oclock',
    title: 'Three O’Clock',
    minutes: 2,
    mode: 'equal',
    symbol: 'giant',
    prompt: 'Sit tall, easy and steady. The afternoon can start again from here.',
  },
  {
    id: 'quiet-noise',
    title: 'Quiet the Noise',
    minutes: 2,
    mode: 'natural',
    variation: 'hum',
    symbol: 'sentinel',
    prompt: 'Find one steady sound and rest beside it. Come back to it whenever you drift.',
  },
  {
    id: 'before-speaking',
    title: 'Before I Speak',
    minutes: 3,
    mode: 'natural',
    variation: 'hum',
    symbol: 'architect',
    prompt: 'Take one slow, full breath in. Your words can wait for you.',
  },
  {
    id: 'lights-low',
    title: 'Lights Low',
    minutes: 4,
    mode: 'natural',
    symbol: 'vessel',
    silent: true,
    prompt: 'There is nothing left to do today. The screen will dim. Tap it to wake.',
  },
]
export const standalone: Entry[] = [
  {
    id: 'minute',
    title: 'One quiet minute',
    minutes: 1,
    mode: 'natural',
    symbol: 'ember',
    prompt: 'Sit down. Let one minute be enough.',
  },
  {
    id: 'sama-vritti',
    tags: ['Focus', 'Traditional'],
    paces: [[4, 0, 4, 0], [5, 0, 5, 0], [6, 0, 6, 0]],
    title: 'Sama Vṛtti',
    minutes: 2,
    mode: 'equal',
    mudra: 'jnana', symbol: 'architect',
    prompt: 'In and out, the same length. Breathe in gently through your nose, then let it go for the same count.',
  },
  {
    id: 'anulom-vilom',
    tags: ['Calm', 'Traditional'],
    mudra: 'vishnu',
    title: 'Anulom Vilom',
    minutes: 2,
    mode: 'sides',
    symbol: 'alchemist',
    prompt: 'One side, then the other, like a slow tide. Close the right nostril gently with your thumb and breathe in left. Close the left with your ring finger, release the right and breathe out. Breathe in right, then out left. Skip if blocked.',
  },
  {
    id: 'bhramari',
    tags: ['Calm', 'Sleep', 'Traditional'],
    title: 'Bhrāmarī',
    minutes: 2,
    mode: 'hum',
    mudra: 'yoni', symbol: 'sentinel',
    prompt: 'A soft hum, like a bee on a warm afternoon. With lips softly together, hum gently as you breathe out. Stop before running out of air. Skip humming with a nose or ear infection.',
  },
  {
    id: 'long-exhale',
    tags: ['Calm', 'Sleep'],
    paces: [[3, 0, 4, 0], [3, 0, 6, 0], [4, 0, 8, 0]],
    title: 'Long exhale',
    minutes: 2,
    mode: 'soft',
    mudra: 'hridaya', symbol: 'spark',
    prompt: 'With every breath out, let the day go. Breathe out a little more slowly, only while it feels good. Return to your own rhythm whenever you wish.',
  },
  {
    id: 'resonance',
    tags: ['Calm', 'Focus'],
    title: 'Resonance',
    minutes: 2,
    mode: 'resonance',
    mudra: 'anjali', symbol: 'vessel',
    prompt: 'Slow and even, like a calm sea. Keep each breath light. Switch to your own pace if the count feels long.',
  },
  {
    id: 'box', tags: ['Focus'],
    paces: [[3, 3, 3, 3], [4, 4, 4, 4], [5, 5, 5, 5]], title: 'Sama Vṛtti · Box Breath', mudra: 'jnana', symbol: 'architect', mode: 'box', minutes: 1,
    prompt: 'Four equal sides, one steady breath. Inhale, hold, exhale and pause for the same count. Keep the holds soft. Skip them if uncomfortable. Choose your own pace anytime.',
  },
  {
    id: 'wind-down', tags: ['Sleep'], title: '4-7-8 Wind-Down · Viṣama Vṛtti', mudra: 'udara', symbol: 'spark', mode: 'windDown', minutes: 1,
    prompt: 'For the end of a long day. Inhale for 4, hold for 7, exhale gently for 8. Never strain to finish a count. Choose your own pace anytime.',
  },
  {
    id: 'deep-breath', title: 'Deep yogic breath', mudra: 'udara', symbol: 'giant', mode: 'equal', minutes: 2,
    tags: ['Calm', 'Traditional'], paces: [[4, 0, 4, 0], [5, 0, 5, 0], [6, 0, 6, 0]],
    prompt: 'Fill up slowly, like a jug of water. Let the breath begin low, then widen, then rise. Let it leave from the top down. Keep every part of it easy.',
    more: ['Where to feel the breath', 'Rest a hand low on your belly and feel it lift. Then let the breath widen to both sides. Last, let it rise as high as your heart. Any one of these is enough on its own.'],
  },
  {
    id: 'chandra-bhedi', title: 'Chandra Bhedī', symbol: 'vessel', mode: 'lunar', minutes: 2,
    tags: ['Calm', 'Sleep', 'Traditional'], mudra: 'vishnu',
    prompt: 'The moon breath, cool and slow. In tradition it is the cooling side. Always breathe in through the left nostril and out through the right. Close the other side gently each time. Skip if your nose is blocked.',
  },
  {
    id: 'surya-bhedi', title: 'Sūrya Bhedī', symbol: 'spark', mode: 'solar', minutes: 2,
    tags: ['Energy', 'Traditional'], mudra: 'vishnu',
    prompt: 'The sun breath, warm and bright. In tradition it is the warming side. Always breathe in through the right nostril and out through the left. Close the other side gently each time. Skip if your nose is blocked.',
  },
  {
    id: 'ujjayi', title: 'Ujjāyī', mudra: 'kali', symbol: 'architect', mode: 'equal', minutes: 2,
    tags: ['Focus', 'Energy', 'Traditional'], paces: [[4, 0, 4, 0], [4, 0, 6, 0]],
    prompt: 'The ocean breath, a quiet wave you can hear. Breathe as if fogging a mirror, with your lips closed. Keep the sound so soft that only you can hear it. Let go if your throat tightens.',
  },
  {
    id: 'shitali', title: 'Śītalī', mudra: 'chin', symbol: 'giant', mode: 'equal', minutes: 2,
    tags: ['Calm', 'Traditional'], paces: [[4, 0, 4, 0], [4, 0, 6, 0]],
    prompt: 'Sip the air like something cool on a hot day. Curl the sides of your tongue and draw the breath in. Close your lips and breathe out through your nose. If your tongue does not roll, try Śītkārī. Skip it in cold or dusty air.',
  },
  {
    id: 'shitkari', title: 'Śītkārī', mudra: 'chin', symbol: 'spark', mode: 'equal', minutes: 2,
    tags: ['Calm', 'Traditional'], paces: [[4, 0, 4, 0], [4, 0, 6, 0]],
    prompt: 'A cool hiss in, a warm breath out. Rest your teeth lightly together, part your lips and draw the air in. Close your lips and breathe out through your nose. Skip it in cold air or with sensitive teeth.',
  },
  {
    id: 'nada', title: 'Nādānusandhāna', symbol: 'sentinel', mode: 'sound', minutes: 3,
    tags: ['Calm', 'Traditional'], mudra: 'chin',
    prompt: 'Let one long sound carry the breath out. Chant A, U, M and then Om, softly. Feel A low down, U in your heart and M like a hum behind your eyes. Stop before you run out of air.',
    more: ['Hands for each sound', 'A, Chin Mudrā: thumb and first finger touching, palm up. U, Chinmaya Mudrā: curl the other three fingers in. M, Ādi Mudrā: thumb inside a soft fist. Om, Brahma Mudrā: both soft fists knuckle to knuckle at the navel. Or keep Chin Mudrā throughout.'],
  },
  {
    id: 'triangle', title: 'Triangle breath', mudra: 'chakra', symbol: 'alchemist', mode: 'triangle', minutes: 1,
    tags: ['Focus'],
    prompt: 'Three equal sides, then begin again. Inhale, hold and exhale for the same count. Keep the hold soft. Skip the hold if it feels uncomfortable. Choose your own pace anytime.',
  },
  {
    id: 'one-one-two', title: 'One · one · two', mudra: 'hridaya', symbol: 'vessel', mode: 'ratio', minutes: 1,
    tags: ['Calm', 'Traditional'], paces: [[3, 3, 6, 0], [4, 4, 8, 0]],
    prompt: 'One in, one still, two to let go. Hold lightly for the same count as the inhale, then exhale for twice as long. Never force the hold or the exhale. Choose your own pace anytime.',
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

// One free lesson in English for each practice, chosen for its teacher over its views. docs/VIDEOS.md
// records what was checked. The app only opens them on request, in YouTube or a browser.
const lessons = {
  'sama-vritti': 'jbRELdep-QU',
  'anulom-vilom': '8VwufJrUhic',
  bhramari: 'RSwbziCfPjk',
  'long-exhale': 'P76kKuA1hA0',
  resonance: 'PUL7wao0Sek',
  box: 'tEmt1Znux58',
  'wind-down': 'YRPh_GaiL8s',
  'deep-breath': 'Un-6J2rI9aU',
  'chandra-bhedi': 'QGN8I7Ydvwo',
  'surya-bhedi': 'nSZ6cSYhrUo',
  ujjayi: 'IQrsJ-yZWV8',
  shitali: 'sXai5Wvcg1M',
  shitkari: 'hMZHdLi4HZg',
  nada: 'nBFyrKYI6TU',
  triangle: 'iv_kWsoL6L8',
  'one-one-two': '9-A7zWwTWfQ',
} as const
export const handVideos = {
  vishnu: 'DNi7g2A8bYg',
  yoni: 'GfiguTRAqOY',
  chin: 'Tg-J8gNGHzU',
  jnana: 'e4sTHEktMCg',
  kali: 'uSejMl2dD0s',
  anjali: 'gmWrbhKbB60',
  hridaya: '2-WMJpoi8Qo',
  udara: '7Ep5mKuRmAA',
  chakra: 'sn3bnEf8whs',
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
