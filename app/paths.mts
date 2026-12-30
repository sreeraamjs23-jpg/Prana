/*
 * The paths a person can choose after their first 21 days. Every breath here is hold-free and
 * already in the library. Lines follow the same rules as the first path: 4 to 10 words, no anatomy.
 */
export type Way = 'soft' | 'equal' | 'hum' | 'lunar' | 'sides' | 'natural' | 'sound'
type Day = [title: string, line: string, mode: Way, counts: [number, number] | null, shield: string, words: string]
export type Path = {
  id: 'sleep' | 'focus' | 'pressure'
  name: string
  title: string
  line: string
  weeks: [string, string, string]
  cup: string
  cupWords: string
  color: string
  // Rim, gem and motif for the shields of this path.
  metal: string[]
  stone: string[]
  motifs: string[]
  days: Day[]
}
export const FREE_DAYS = 3
export const paths: Path[] = [
  {
    id: 'sleep',
    name: 'Sleep',
    title: 'The Night River',
    line: 'For the last quiet minutes of your day.',
    weeks: ['Let the day go', 'Hum and moonlight', 'Drift without a guide'],
    cup: 'The Moon Lamp',
    cupWords: 'Twenty-one evenings, each one put gently to bed.',
    color: '#9db4ff',
    metal: ['#66749f', '#f7f9ff', '#93a5d3', '#dde6fb', '#5a678f'],
    stone: ['#26336b', '#2c2a6e', '#1f2f5c'],
    motifs: [
      'M118 66A36 36 0 1 0 136 118A30 30 0 0 1 118 66Z',
      'M100 62V72 M82 72H118L124 118H76Z M100 84Q90 98 100 108Q110 98 100 84 M84 128H116',
      'M60 92Q75 80 90 92T120 92T140 90 M60 108Q75 96 90 108T120 108T140 106 M70 124Q84 113 98 124T128 123',
      'M88 68L92 80 104 84 92 88 88 100 84 88 72 84 84 80Z M118 98L121 107 130 110 121 113 118 122 115 113 106 110 115 107Z M116 70V78 M112 74H120',
      'M66 116Q66 98 84 98Q88 78 106 80Q122 82 122 98Q138 98 138 112Q138 122 126 122H74Q66 122 66 116Z',
      'M100 126Q80 112 84 84Q96 92 100 126Q104 92 116 84Q120 112 100 126Z M72 130H128',
      'M100 64A36 36 0 1 1 99.9 64 M100 64Q82 100 100 136 M112 84V84.1 M118 102V102.1 M110 118V118.1',
    ],
    days: [
      ['Close the day', 'Tonight, only this one breath matters.', 'soft', [3, 4], 'First Star', 'You chose rest over one more scroll.'],
      ['Lights down', 'Turn one lamp off, then breathe.', 'soft', [3, 4], 'Lantern', 'A small light, and a slower evening.'],
      ['Leave the list', 'Tomorrow can carry its own list.', 'soft', [3, 5], 'Slow Water', 'Three nights. The river knows you now.'],
      ['Phone far away', 'Put the bright things out of reach.', 'soft', [3, 5], 'Two Stars', 'You are learning how your evenings feel.'],
      ['Soft landing', 'Let the bed do all the holding.', 'soft', [3, 5], 'Cloud', 'You let something else hold you tonight.'],
      ['Unfinished is fine', 'Some things are allowed to wait.', 'soft', [3, 6], 'Closed Lotus', 'You left it unfinished, and nothing broke.'],
      ['A week of nights', 'Notice which night felt the kindest.', 'soft', [3, 6], 'Half Moon', 'Seven evenings, each a little quieter.'],
      ['The low hum', 'Hum like a boat engine far away.', 'hum', null, 'Night Ferry', 'A new week, carried on a quiet hum.'],
      ['Hum it smaller', 'Let each hum end softer than the last.', 'hum', null, 'Moth', 'Nine nights of finding the softer light.'],
      ['Moon breath', 'Cool and slow, like stone at night.', 'lunar', null, 'Moonstone', 'Ten evenings. The moon has seen them all.'],
      ['Moon on water', 'Let the moon breath find its own pace.', 'lunar', null, 'Reflection', 'Past halfway, and the water is still.'],
      ['Long goodbye', 'Say goodnight to the day, slowly.', 'soft', [4, 7], 'Harbour', 'Twelve nights of coming safely in.'],
      ['Room for rain', 'Listen as if it rains just outside.', 'soft', [4, 7], 'Night Rain', 'You made the dark feel like shelter.'],
      ['Two weeks slower', 'Go back to the hum you liked.', 'hum', null, 'Full Moon', 'Fourteen nights. Look how bright that is.'],
      ['Fewer words', 'You need less from me tonight.', 'soft', [4, 8], 'Owl', 'You can find your way in the dark.'],
      ['Eyes closed first', 'Begin before you look for me.', 'soft', [4, 8], 'Night Garden', 'Something in you opens after sunset.'],
      ['Nobody counting', 'Breathe any way that feels like drifting.', 'natural', null, 'Driftwood', 'No numbers tonight, and you still arrived.'],
      ['The moon again', 'One more slow walk by moonlight.', 'lunar', null, 'Tide', 'You come and go as gently as water.'],
      ['Your own goodnight', 'Choose the breath that feels like home.', 'soft', [4, 8], 'Hearthlight', 'You made a small ritual that is yours.'],
      ['Nearly silent', 'Tonight the river does the talking.', 'natural', null, 'Milky Way', 'One more night, and the sky is full.'],
      ['Goodnight', 'You know the way from here.', 'soft', [4, 8], 'Moonrise River', 'Twenty-one nights. Sleep on that.'],
    ],
  },
  {
    id: 'focus',
    name: 'Focus',
    title: 'The Clear Lamp',
    line: 'For the minute before the work that matters.',
    weeks: ['One thing', 'Side to side', 'Stay with it'],
    cup: 'The Clear Flame',
    cupWords: 'Twenty-one beginnings, and each time you stayed.',
    color: '#7fe3c2',
    metal: ['#8a6a2c', '#fff6cf', '#c99c48', '#ffe6a3', '#7a5a22'],
    stone: ['#14594d', '#0f4a5a', '#1d5a38'],
    motifs: [
      'M100 62Q124 88 116 108Q112 122 100 122Q88 122 84 108Q80 92 100 62Z M78 132H122',
      'M66 126L126 72 M126 72L104 74 M126 72L122 94 M66 126L70 112 M66 126L80 124',
      'M100 66A34 34 0 1 1 99.9 66 M100 82A18 18 0 1 1 99.9 82 M100 97V103 M97 100H103',
      'M76 74H124L138 94 100 134 62 94Z M62 94H138 M88 94L100 134 112 94 M88 94L96 74 M112 94L104 74',
      'M60 100Q60 80 80 80Q92 80 100 100Q108 120 120 120Q140 120 140 100Q140 80 120 80Q108 80 100 100Q92 120 80 120Q60 120 60 100Z',
      'M60 100Q100 62 140 100Q100 138 60 100Z M100 86A14 14 0 1 1 99.9 86',
      'M84 72A16 16 0 1 1 83.9 72 M94 100L128 132 M114 119L122 111 M121 126L128 119',
    ],
    days: [
      ['One tab', 'Close everything except this breath.', 'equal', [4, 4], 'Spark Lit', 'You started. Most things end before that.'],
      ['Name the thing', 'Say the one task, then breathe.', 'equal', [4, 4], 'Arrow', 'You pointed yourself at one thing.'],
      ['Three clear minutes', 'Give the start more care than the end.', 'equal', [4, 4], 'Target', 'Three days of choosing where to look.'],
      ['Begin badly', 'A rough start still counts as starting.', 'equal', [4, 4], 'Rough Diamond', 'You did not wait to feel ready.'],
      ['Come back sooner', 'Wandered? Good. Come back a little sooner.', 'equal', [4, 4], 'Loop', 'You came back. That is the whole skill.'],
      ['Look at one point', 'Rest your eyes on one small thing.', 'equal', [4.5, 4.5], 'Open Eye', 'You saw one thing properly today.'],
      ['Clear week', 'Which start felt lightest this week?', 'equal', [4.5, 4.5], 'Key', 'Seven clean starts are a kind of key.'],
      ['Left, then right', 'One side, then the other, no hurry.', 'sides', null, 'Weaver', 'Two sides, one quiet thread between.'],
      ['Balance', 'Let neither side win today.', 'sides', null, 'Scales', 'Nine days, and a steadier middle.'],
      ['Between two tasks', 'Leave the last task before the next.', 'equal', [5, 5], 'Bridge', 'You crossed over without rushing.'],
      ['Slow is smooth', 'Slow down until it feels smooth.', 'equal', [5, 5], 'Whetstone', 'Past halfway, and a little sharper.'],
      ['Quiet corners', 'Weave gently, and let the edges blur.', 'sides', null, 'Loom', 'Twelve threads, all in one cloth.'],
      ['Before you answer', 'One breath, then the reply.', 'equal', [5, 5], 'Pause Stone', 'You left a gap, and used it well.'],
      ['Two clear weeks', 'Go back to your cleanest start.', 'sides', null, 'Prism', 'Fourteen days of bringing light to a point.'],
      ['Longer line', 'Stay with one line a little longer.', 'equal', [5, 5], 'Compass Rose', 'You know which way is yours.'],
      ['Even keel', 'Keep it level, like water in a bowl.', 'equal', [5.5, 5.5], 'Still Bowl', 'Not one drop spilled today.'],
      ['No numbers', 'Drop the count. Keep the thread.', 'natural', null, 'Free Thread', 'You held on without being told how.'],
      ['Deep water', 'Go where the noise cannot follow.', 'equal', [5.5, 5.5], 'Diver', 'Eighteen days down, and clear water here.'],
      ['Your own start', 'Begin the way that works for you.', 'equal', [5.5, 5.5], 'Signature', 'This way of starting belongs to you.'],
      ['Hardest first', 'Breathe, then meet the hardest thing.', 'sides', null, 'Whole Flame', 'One more, and the lamp burns clear.'],
      ['Clear lamp', 'Light it whenever you need to see.', 'equal', [5.5, 5.5], 'Clear Lamp', 'Twenty-one days of finding the one thing.'],
    ],
  },
  {
    id: 'pressure',
    name: 'Calm under pressure',
    title: 'The Still Mountain',
    line: 'For the meeting, the exam, the hard talk.',
    weeks: ['Find the ground', 'Carry it with you', 'Stand in the wind'],
    cup: 'The Still Mountain Cup',
    cupWords: 'The wind still blew. You learned how to stand.',
    color: '#ffb59a',
    metal: ['#8f4a3a', '#ffe9dc', '#d08a6c', '#ffcdb4', '#7d3d30'],
    stone: ['#5a2b34', '#4b2b4f', '#5e3526'],
    motifs: [
      'M56 126L88 74 104 100 114 86 144 126Z M80 87L88 96 95 86',
      'M100 72V134 M100 60A6 6 0 1 1 99.9 60 M84 84H116 M66 108Q70 134 100 134Q130 134 134 108 M66 108L60 118 M134 108L140 118',
      'M58 118Q100 62 142 118 M58 118V130 M142 118V130 M78 98V130 M100 90V130 M122 98V130 M54 130H146',
      'M72 132Q72 118 100 118Q128 118 128 132Z M80 116Q80 102 100 102Q120 102 120 116 M87 100Q87 88 100 88Q113 88 113 100 M93 86Q93 76 100 76Q107 76 107 86',
      'M88 132L93 82H107L112 132Z M90 82H110V72H90Z M84 72L66 64 M116 72L134 64 M84 78L64 80 M116 78L136 80 M100 66V60',
      'M100 134V96 M100 108L82 94 M100 104L118 90 M100 64Q126 66 128 88Q126 104 100 102Q74 104 72 88Q74 66 100 64Z',
      'M62 104A38 38 0 0 1 138 104Q126 94 119 104Q109 94 100 104Q91 94 81 104Q74 94 62 104Z M100 66V60 M100 104V126Q100 136 110 134',
    ],
    days: [
      ['Two feet down', 'Feel the ground. It is not going anywhere.', 'soft', [3, 4], 'Bedrock', 'You found the floor. Start there.'],
      ['A longer goodbye', 'Let the out breath take its time.', 'soft', [3, 4], 'Anchor', 'Two days of not being pulled away.'],
      ['Before the door', 'Breathe once before you walk in.', 'soft', [3, 5], 'Doorway', 'You arrived before you entered.'],
      ['It can be loud', 'Let it be loud out there.', 'soft', [3, 5], 'Cairn', 'One stone, then another, then another.'],
      ['Name it, let it', 'Call the feeling by name, then breathe.', 'soft', [3, 5], 'Lighthouse', 'The waves came. The light stayed on.'],
      ['Slower than them', 'You are allowed to answer slowly.', 'soft', [4, 6], 'Old Tree', 'You took your time, and it held.'],
      ['Ground week', 'When did you feel most steady this week?', 'soft', [4, 6], 'Shelter', 'Seven days of dry ground.'],
      ['Even steps', 'In and out, like steady footsteps.', 'equal', [5, 5], 'Footpath', 'You can take this path anywhere now.'],
      ['Eyes open', 'Try this one looking straight ahead.', 'equal', [5, 5], 'Watchtower', 'Calm with your eyes wide open.'],
      ['Nobody can tell', 'A quiet breath nobody else will notice.', 'equal', [5, 5], 'Hidden Spring', 'You kept something cool underneath.'],
      ['Shake it out', 'Hum the last hard moment away.', 'hum', null, 'Bronze Bell', 'Past halfway. Hear how clear you ring.'],
      ['The hard talk', 'Picture the talk. Breathe through it here.', 'soft', [4, 6], 'Olive Branch', 'You practised the peace before the talk.'],
      ['After the storm', 'Let the last of it blow through.', 'hum', null, 'Clear Sky', 'It passed, and you are still here.'],
      ['Two weeks steady', 'Return to the breath that held you.', 'equal', [5.5, 5.5], 'Plateau', 'Fourteen days up, with room to stand.'],
      ['Wind picks up', 'Keep the pace when your mind speeds up.', 'equal', [5.5, 5.5], 'Kite', 'You used the wind instead of fighting.'],
      ['Mistakes happen', 'Breathe first. Fix it after.', 'soft', [4, 7], 'Mended Bowl', 'The gold is where it broke.'],
      ['No guide rail', 'No counting. Stand by yourself for a while.', 'natural', null, 'Lone Pine', 'You stood up there on your own.'],
      ['Weigh it lightly', 'Hold the outcome with an open hand.', 'soft', [4, 7], 'Feather', 'Eighteen days, and lighter for them.'],
      ['Your own signal', 'Choose one breath as your secret signal.', 'soft', [4, 7], 'Signal Fire', 'You can call this calm back anytime.'],
      ['Right in the middle', 'Be the quiet place in the room.', 'natural', null, 'Eye of Calm', 'One more step to the top.'],
      ['Still mountain', 'Weather comes and goes. You stay.', 'equal', [5.5, 5.5], 'Still Mountain', 'Twenty-one days. Look how you stand.'],
    ],
  },
]
export const pathOf = (id: unknown): Path | null => paths.find((p) => p.id === id) ?? null
/** The first path is always free, and so are the first days of every other. */
export const open = (id: unknown, day: number, owned: boolean) => owned || !pathOf(id) || day <= FREE_DAYS
