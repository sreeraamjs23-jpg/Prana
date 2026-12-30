# Voice script

Fifty-one short lines for someone whose eyes are closed. Record them in one sitting of about 15 minutes, or audition a synthetic voice on the same lines. Nothing here ships in the app until you add a recording. The app stays silent wherever a file is missing.

## How to record

1. Pick a small, soft room. A wardrobe full of clothes works well. Switch the fan and the phone's alerts off.
2. Hold the phone a hand's width away and a little to one side, so the breath does not hit the microphone.
3. Speak as if someone in the same room has almost fallen asleep. Smile a little. Do not perform.
4. Read each line twice with three seconds of silence between. Keep the better one.
5. Breath cues must be short. Finish an inhale line within 2 seconds and an exhale line within 3, because the shortest breath in the app is 2 seconds.
6. Leave 0.2 seconds of quiet at the start and let the end fall away by itself.

Save the originals as WAV. This turns one into the file the app expects:

```sh
ffmpeg -i inhale_1.wav -ac 1 -ar 48000 -af loudnorm=I=-20:TP=-3 -c:a libopus -b:a 32k inhale_1.opus
```

At that quality all the lines together are well under 1 MB.

If you audition ElevenLabs or another service, compare the same five lines first: `inhale_1`, `exhale_2`, `open_sentinel`, `yogic_3` and `shanti_close`. Sanskrit is where a synthetic voice usually slips. Check that your plan allows commercial use, and only clone a voice whose owner has agreed in writing.

## How to say the Sanskrit

Stress falls on the long syllables. Keep every word soft and unhurried.

| Word | Say it | Listen for | Meaning |
| --- | --- | --- | --- |
| Pūraka | POO-ruh-kuh | Long first "oo", both last vowels short | The breath in |
| Kumbhaka | KOOM-bhuh-kuh | "u" as in "put", a small puff of air on "bh" | The quiet pause |
| Rechaka | RAY-chuh-kuh | "ch" as in "chair" | The breath out |
| Śāntiḥ | SHAAN-tih | Soft "sh", long "aa", tongue on the teeth for "t", then a light echo, "tih-hi" | Peace |
| Bhrāmarī | BHRAA-muh-ree | A puff of air on "bh", long first and last vowels | The humming bee breath |
| Anulom Vilom | uh-noo-LOHM vee-LOHM | Long "o" as in "home". In Hindi speech the "i" of Vilom is short | One side, then the other |
| Prāṇātma | praa-NAAT-muh | Both "aa" sounds long, "ṇ" with the tongue curled back | The app's name |

## Breath cues

Spoken in the first rounds, then the voice steps back. The words sit on top of a breath, so keep them light.

| File | Line | How it should feel |
| --- | --- | --- |
| `voice/inhale_1.opus` | Breathe in, slowly. | Rising, unhurried |
| `voice/inhale_2.opus` | Let the breath arrive. | As if greeting someone |
| `voice/inhale_3.opus` | Softly, breathe in. | Almost a whisper |
| `voice/inhale_4.opus` | And in again. | Warm, already familiar |
| `voice/hold_in_1.opus` | Rest here, lightly. | Still, never strict |
| `voice/hold_in_2.opus` | Full, and quiet. | Let the last word hang |
| `voice/exhale_1.opus` | And let it go. | Falling, like setting down a bag |
| `voice/exhale_2.opus` | Let the day leave. | A long, soft last word |
| `voice/exhale_3.opus` | Breathe out, slowly. | Slower than the inhale |
| `voice/exhale_4.opus` | All the way out. | Gentle, not a push |
| `voice/hold_out_1.opus` | Stay in the quiet. | Barely there |
| `voice/hold_out_2.opus` | Nothing to do here. | A small smile |
| `voice/left_in.opus` | In through the left. | Clear, because it guides the hand |
| `voice/right_out.opus` | Out through the right. | Clear and falling |
| `voice/right_in.opus` | In through the right. | Clear and rising |
| `voice/left_out.opus` | Out through the left. | Clear and falling |
| `voice/hum_1.opus` | Now a soft hum. | Let your voice nearly hum the word |
| `voice/hum_2.opus` | Hum, and feel it glow. | Playful, close |
| `voice/sound_1.opus` | Let the sound carry you. | Leaves room for the chant |

## Settling in

| File | Line | How it should feel |
| --- | --- | --- |
| `voice/settle_1.opus` | Get comfortable. There is no hurry. | Opening a door for someone |
| `voice/settle_2.opus` | Let your eyes close when they want to. | Slow, trailing off |
| `voice/settle_3.opus` | Sit tall, easy, and steady. | Three even steps |
| `voice/settle_4.opus` | Drop the tension. Just rest. | A sigh between the two |

## Six characters, six openings

Each is the character's own first line from the app, so the words on screen and the voice agree. One person can record all six. Change the pace, not the accent.

| File | Line | How it should feel |
| --- | --- | --- |
| `voice/open_spark.opus` | Hello, breath. Good to meet you. | Agni: quick, bright, a grin |
| `voice/open_giant.opus` | Every sunrise starts small. So does this breath. | Sūrya: warm, encouraging, open |
| `voice/open_alchemist.opus` | One breath. One light. Nothing else yet. | Ekāgra: clear, a full stop after each |
| `voice/open_sentinel.opus` | Come in softly. There is nothing you need to do. | Śānti: the slowest and softest of all |
| `voice/open_architect.opus` | Nothing to get right. Just begin. | Dhairya: plain, low, sure |
| `voice/open_vessel.opus` | Your breath moves like ripples on still water. | Ojas: one long flowing line |

## Between rounds

| File | Line | How it should feel |
| --- | --- | --- |
| `voice/rest_1.opus` | Rest now. Breathe any way you like. | Letting go of the count |
| `voice/ease_1.opus` | If it feels like effort, do less. | Kind, never a warning |
| `voice/fade_1.opus` | I will be quiet now. Keep going. | The voice steps out of the room |
| `voice/last_1.opus` | One last round, as soft as you can. | Slower than before |

## Closing

| File | Line | How it should feel |
| --- | --- | --- |
| `voice/close_1.opus` | Let the counting go. Just be here. | Everything loosens |
| `voice/close_2.opus` | Come back slowly. Take your time. | Waking someone gently |
| `voice/close_3.opus` | Carry a little of this with you. | Warm, a goodbye |
| `voice/palm_close.opus` | Cup your warm palms over your closed eyes. | Slow, with warmth on "warm" |
| `voice/shanti_close.opus` | Śāntiḥ, śāntiḥ, śāntiḥ. Peace, all around you. | Each softer than the one before |

## Short thoughts

One plays before the first breath, and only in the tradition a person has chosen.

### Universal Calm

| File | Line | How it should feel |
| --- | --- | --- |
| `voice/calm_1.opus` | There is nothing to fix right now. | Relief |
| `voice/calm_2.opus` | You have time for this one breath. | Generous |
| `voice/calm_3.opus` | Let this moment be enough. | Quiet and certain |
| `voice/calm_4.opus` | Wherever you are is a fine place to begin. | Friendly |

### Yogic · Patañjali

| File | Line | How it should feel |
| --- | --- | --- |
| `voice/yogic_1.opus` | Let your seat be steady, and let it be sweet. | A smile on "sweet" |
| `voice/yogic_2.opus` | The mind grows quiet as the breath leaves. | Follow your own exhale |
| `voice/yogic_3.opus` | Pūraka, the breath in. Rechaka, the breath out. | Teach it once, kindly |
| `voice/yogic_4.opus` | Kumbhaka, the quiet between. Only if it is easy. | Permission, not an order |

### Introspection · Gītā & SKY

| File | Line | How it should feel |
| --- | --- | --- |
| `voice/self_1.opus` | When the mind wanders, bring it home kindly. | Patient |
| `voice/self_2.opus` | Be your own friend in this breath. | Close and personal |
| `voice/self_3.opus` | Rivers pour in. The sea stays full and still. | Wide and slow |
| `voice/self_4.opus` | Thoughts come and go. You are the one watching. | Simple, no mystery |

## Where the thoughts come from

These are our own short paraphrases, not translations. Say so wherever the app credits them.

- `yogic_1` echoes Yoga Sūtra II.46, on a seat that is steady and at ease. `yogic_2` echoes I.34, on calming the mind through the breath.
- `yogic_3` and `yogic_4` only name the parts of a breath.
- `self_1` echoes Bhagavad Gītā 6.26, `self_2` echoes 6.5 and 6.6, and `self_3` echoes 2.70.
- `self_4` and every Universal Calm line are original.
- "SKY" is used by other organisations for their own breathing programmes. We borrow no words or method from them. Keep it out of the app's own labels unless you have their permission. "Introspection · Gītā" is the safe name.

Ask a teacher to hear the Sanskrit lines before release.
