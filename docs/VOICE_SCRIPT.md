# Voice script

Fifty short lines for someone whose eyes are closed, and 177 lines for the days of each path at the end. Record them in one sitting of about 15 minutes, or audition a synthetic voice on the same lines. Nothing here ships in the app until you add a recording. The app stays silent wherever a file is missing.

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

Spoken in the first rounds, then the voice steps back. The words sit on top of a breath, so keep them light. Holds are silent, so the four hold lines are kept but not spoken. A line that would outlast its breath is swapped for a shorter one or left out.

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

## The line of the day

One line for each day of each path, spoken while the practice settles and shown on the screen. Every one ends before the first breath at five seconds.

### Sleep, Focus and Calm under pressure

| File | Line |
| --- | --- |
| `voice/sleep_1.opus` | Tonight, only this one breath matters. |
| `voice/sleep_2.opus` | Turn one lamp off, then breathe. |
| `voice/sleep_3.opus` | Tomorrow can carry its own list. |
| `voice/sleep_4.opus` | Put the bright things out of reach. |
| `voice/sleep_5.opus` | Let the bed do all the holding. |
| `voice/sleep_6.opus` | Some things are allowed to wait. |
| `voice/sleep_7.opus` | Notice which night felt the kindest. |
| `voice/sleep_8.opus` | Hum like a boat engine far away. |
| `voice/sleep_9.opus` | Let each hum end softer than the last. |
| `voice/sleep_10.opus` | Cool and slow, like stone at night. |
| `voice/sleep_11.opus` | Let the moon breath find its own pace. |
| `voice/sleep_12.opus` | Say goodnight to the day, slowly. |
| `voice/sleep_13.opus` | Listen as if it rains just outside. |
| `voice/sleep_14.opus` | Go back to the hum you liked. |
| `voice/sleep_15.opus` | You need less from me tonight. |
| `voice/sleep_16.opus` | Begin before you look for me. |
| `voice/sleep_17.opus` | Breathe any way that feels like drifting. |
| `voice/sleep_18.opus` | One more slow walk by moonlight. |
| `voice/sleep_19.opus` | Choose the breath that feels like home. |
| `voice/sleep_20.opus` | Tonight the river does the talking. |
| `voice/sleep_21.opus` | You know the way from here. |
| `voice/focus_1.opus` | Close everything except this breath. |
| `voice/focus_2.opus` | Say the one task, then breathe. |
| `voice/focus_3.opus` | Give the start more care than the end. |
| `voice/focus_4.opus` | A rough start still counts as starting. |
| `voice/focus_5.opus` | Wandered? Good. Come back a little sooner. |
| `voice/focus_6.opus` | Rest your eyes on one small thing. |
| `voice/focus_7.opus` | Which start felt lightest this week? |
| `voice/focus_8.opus` | One side, then the other, no hurry. |
| `voice/focus_9.opus` | Let neither side win today. |
| `voice/focus_10.opus` | Leave the last task before the next. |
| `voice/focus_11.opus` | Slow down until it feels smooth. |
| `voice/focus_12.opus` | Weave gently, and let the edges blur. |
| `voice/focus_13.opus` | One breath, then the reply. |
| `voice/focus_14.opus` | Go back to your cleanest start. |
| `voice/focus_15.opus` | Stay with one line a little longer. |
| `voice/focus_16.opus` | Keep it level, like water in a bowl. |
| `voice/focus_17.opus` | Drop the count. Keep the thread. |
| `voice/focus_18.opus` | Go where the noise cannot follow. |
| `voice/focus_19.opus` | Begin the way that works for you. |
| `voice/focus_20.opus` | Breathe, then meet the hardest thing. |
| `voice/focus_21.opus` | Light it whenever you need to see. |
| `voice/pressure_1.opus` | Feel the ground. It is not going anywhere. |
| `voice/pressure_2.opus` | Let the out breath take its time. |
| `voice/pressure_3.opus` | Breathe once before you walk in. |
| `voice/pressure_4.opus` | Let it be loud out there. |
| `voice/pressure_5.opus` | Call the feeling by name, then breathe. |
| `voice/pressure_6.opus` | You are allowed to answer slowly. |
| `voice/pressure_7.opus` | When did you feel most steady this week? |
| `voice/pressure_8.opus` | In and out, like steady footsteps. |
| `voice/pressure_9.opus` | Try this one looking straight ahead. |
| `voice/pressure_10.opus` | A quiet breath nobody else will notice. |
| `voice/pressure_11.opus` | Hum the last hard moment away. |
| `voice/pressure_12.opus` | Picture the talk. Breathe through it here. |
| `voice/pressure_13.opus` | Let the last of it blow through. |
| `voice/pressure_14.opus` | Return to the breath that held you. |
| `voice/pressure_15.opus` | Keep the pace when your mind speeds up. |
| `voice/pressure_16.opus` | Breathe first. Fix it after. |
| `voice/pressure_17.opus` | No counting. Stand by yourself for a while. |
| `voice/pressure_18.opus` | Hold the outcome with an open hand. |
| `voice/pressure_19.opus` | Choose one breath as your secret signal. |
| `voice/pressure_20.opus` | Be the quiet place in the room. |
| `voice/pressure_21.opus` | Weather comes and goes. You stay. |

### The six guides

| File | Line |
| --- | --- |
| `voice/spark_2.opus` | Sit down. Put everything down. |
| `voice/spark_3.opus` | Drop it all. Just breathe out. |
| `voice/spark_4.opus` | Catch the light. Ride it home. |
| `voice/spark_5.opus` | Sound down. Breath up. |
| `voice/spark_6.opus` | After work. Phone down. Breathe. |
| `voice/spark_7.opus` | What felt lightest this week? |
| `voice/spark_8.opus` | Same flame. Softer glow. |
| `voice/spark_9.opus` | Running hot? Try the moon breath. |
| `voice/spark_10.opus` | Watch it glow. Then feel it. |
| `voice/spark_11.opus` | Done for now. Enjoy this bit. |
| `voice/spark_12.opus` | Shh. Hear that? You, breathing. |
| `voice/spark_13.opus` | Less help today. You know how. |
| `voice/spark_14.opus` | Keep the bit you loved. |
| `voice/spark_15.opus` | You go first. I’ll follow. |
| `voice/spark_16.opus` | Pick a spot. Make it yours. |
| `voice/spark_17.opus` | Go quiet. What’s glowing in there? |
| `voice/spark_18.opus` | No numbers. Just you. |
| `voice/spark_19.opus` | Your favourite again? Go on. |
| `voice/spark_21.opus` | One breath. Then answer them. |
| `voice/giant_2.opus` | Sit tall and easy, like a hill at dawn. |
| `voice/giant_3.opus` | Let your face feel the sun, even indoors. |
| `voice/giant_4.opus` | Watch the gold light climb over the hills. |
| `voice/giant_5.opus` | Let the quiet warm you up slowly. |
| `voice/giant_6.opus` | Tie this breath to your first cup of tea. |
| `voice/giant_7.opus` | Look how much light one week let in. |
| `voice/giant_8.opus` | Come back to that first line of gold. |
| `voice/giant_9.opus` | Stay with your rhythm, or try the sun breath. |
| `voice/giant_10.opus` | See the light. Now feel its warmth inside. |
| `voice/giant_11.opus` | Rest here, like a hill in the sunshine. |
| `voice/giant_12.opus` | Listen for the first friendly sound around you. |
| `voice/giant_13.opus` | You know the way up this hill now. |
| `voice/giant_14.opus` | Keep whatever made the day feel brighter. |
| `voice/giant_15.opus` | Take your time. The sun always does. |
| `voice/giant_16.opus` | Find a seat where the daylight reaches you. |
| `voice/giant_17.opus` | Feel each breath in, like a slow sunrise. |
| `voice/giant_18.opus` | The sun never counts. Breathe when you’re ready. |
| `voice/giant_19.opus` | Go back to the day that felt warmest. |
| `voice/giant_21.opus` | Take this warmth into the next small thing. |
| `voice/alchemist_2.opus` | Sit down, and let one thing matter. |
| `voice/alchemist_3.opus` | Put the other thoughts down for a minute. |
| `voice/alchemist_4.opus` | Follow one thread, all the way out and back. |
| `voice/alchemist_5.opus` | Lost your place? The soft sound brings you back. |
| `voice/alchemist_6.opus` | Close one tab. Take one breath. |
| `voice/alchemist_7.opus` | What brought you back when you wandered? |
| `voice/alchemist_8.opus` | Every thread meets in the middle. Rest there. |
| `voice/alchemist_9.opus` | Keep one thread, or weave from side to side. |
| `voice/alchemist_10.opus` | First look at the light. Then feel the air. |
| `voice/alchemist_11.opus` | Between rounds, there is nothing to finish. |
| `voice/alchemist_12.opus` | Find one quiet sound and stay beside it. |
| `voice/alchemist_13.opus` | Wandered off? Good. Begin again from here. |
| `voice/alchemist_14.opus` | Keep the simplest thing that worked. |
| `voice/alchemist_15.opus` | Choose your thread before the light begins. |
| `voice/alchemist_16.opus` | Face a calm corner. Let the rest blur. |
| `voice/alchemist_17.opus` | Hear one sound without giving it a name. |
| `voice/alchemist_18.opus` | Let the numbers go. Keep the thread. |
| `voice/alchemist_19.opus` | Return to the one day you’d repeat. |
| `voice/alchemist_21.opus` | Stand up with one clear next step. |
| `voice/sentinel_2.opus` | Let yourself be held by the chair for a while. |
| `voice/sentinel_3.opus` | You can put down what you carried for others. |
| `voice/sentinel_4.opus` | Let the light come to you, slowly, like evening. |
| `voice/sentinel_5.opus` | As the sound fades, let a little worry fade too. |
| `voice/sentinel_6.opus` | After a long talk, come and sit here with yourself. |
| `voice/sentinel_7.opus` | Think gently of the moment you felt most at ease. |
| `voice/sentinel_8.opus` | Inside the bell, it is always quiet. Rest there. |
| `voice/sentinel_9.opus` | If you like, let the breath out become a hum. |
| `voice/sentinel_10.opus` | Listen to the room, and then listen to yourself. |
| `voice/sentinel_11.opus` | Rest now, slowly, as though someone else is keeping watch. |
| `voice/sentinel_12.opus` | Hear your own breath leave, as soft as a whisper. |
| `voice/sentinel_13.opus` | You need less from me now, and that is lovely. |
| `voice/sentinel_14.opus` | Keep the part that felt like kindness, and stay there. |
| `voice/sentinel_15.opus` | Take this little while for yourself, before anyone else. |
| `voice/sentinel_16.opus` | Find the place at home where you feel most safe. |
| `voice/sentinel_17.opus` | Let the nearest sound arrive, and let it leave again. |
| `voice/sentinel_18.opus` | Let the counting go quiet, and breathe however you wish. |
| `voice/sentinel_19.opus` | Go back to the stillness you liked best, and stay. |
| `voice/sentinel_21.opus` | Leave a little quiet before the next person you meet. |
| `voice/architect_2.opus` | The ground is holding you. Let it. |
| `voice/architect_3.opus` | You can stop trying so hard now. |
| `voice/architect_4.opus` | Follow the arch up. Follow it down. |
| `voice/architect_5.opus` | You need very little. A breath is enough. |
| `voice/architect_6.opus` | Finish one task. Stop here before the next. |
| `voice/architect_7.opus` | Which breath asked the least of you? |
| `voice/architect_8.opus` | Stand under the arches. There is room here. |
| `voice/architect_9.opus` | Keep the pattern, or put it down today. |
| `voice/architect_10.opus` | Watch the pace. Then trust your own. |
| `voice/architect_11.opus` | Rest is part of the work. |
| `voice/architect_12.opus` | Find the quietest part of each breath. |
| `voice/architect_13.opus` | Lean on the guide a little less. |
| `voice/architect_14.opus` | Keep what holds you up. Leave the rest. |
| `voice/architect_15.opus` | Begin without me. You know the way. |
| `voice/architect_16.opus` | Build a small corner for stillness. |
| `voice/architect_17.opus` | When it feels like effort, do less. |
| `voice/architect_18.opus` | No pattern today. You are still held. |
| `voice/architect_19.opus` | Return to an easy day. Improve nothing. |
| `voice/architect_21.opus` | Take this ease somewhere you usually rush. |
| `voice/vessel_2.opus` | Settle slowly, like a boat coming to rest. |
| `voice/vessel_3.opus` | Let the day slide off you like rain. |
| `voice/vessel_4.opus` | Watch a star float on the dark water. |
| `voice/vessel_5.opus` | Let the last sound sink slowly out of reach. |
| `voice/vessel_6.opus` | Place this beside something you already love doing. |
| `voice/vessel_7.opus` | When did this pause feel most like yours? |
| `voice/vessel_8.opus` | The ripple passes. The lake is still there. |
| `voice/vessel_9.opus` | Flow with the count, or drift without it. |
| `voice/vessel_10.opus` | See the light on water. Feel it in you. |
| `voice/vessel_11.opus` | Rest, and feel the warmth in your hands. |
| `voice/vessel_12.opus` | Hear your breath, like a tide at night. |
| `voice/vessel_13.opus` | Let the current carry you a little today. |
| `voice/vessel_14.opus` | Keep the part you look forward to. |
| `voice/vessel_15.opus` | Drift in first. Follow the light later. |
| `voice/vessel_16.opus` | Soften the lights. Make this corner yours. |
| `voice/vessel_17.opus` | This slow rhythm was here before you noticed. |
| `voice/vessel_18.opus` | Nobody counts the waves. Breathe as they do. |
| `voice/vessel_19.opus` | Float back to the day you loved most. |
| `voice/vessel_21.opus` | Pour a little of this calm into tomorrow. |
