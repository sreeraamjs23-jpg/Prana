# Prāṇātma — Breath Studio

An Android breathing guide with a visual timer, guided pranayama and 21 daily lessons, all free. Prāṇātma Plus adds a personal plan, longer flows, patterns in your own history and three more 21-day paths. Each has a free part. Plus opens with a yearly plan or one payment for life, through Google Play. The public website offers a [custom breathing timer](https://pranatma.com/breathing-timer/) with adjustable counts, an own-pace option and [eight practice guides](https://pranatma.com/#exercises).

## Website and Android release

[Website](https://pranatma.com/) · [Google Play announcement](https://pranatma.com/app/) · [Two gentle breaths](https://pranatma.com/pranatma.mp4)

From a clean checkout, follow the environment setup below, install dependencies with `npm ci`, then run `npm run build:site`. The website is in `build/site`. The homepage and guides are static HTML. The /app/ page announces the upcoming Google Play release. The site ships only the assets used by the guides and preview. Test with `node --test tests/site.mjs`. See [Launch guide](LAUNCH.md) for the public URL setting and publication checks. The loose root HTML remains a local shortcut to the compiled player.

## Try it

Open the standalone HTML download offline, or open `index.html` in the prepared source ZIP. From a fresh checkout use Node 24 and npm. Build before opening the root entry.

```sh
npm ci
npm run build:web
```

The web output lives in `app/build/web`. Serve that directory or open the local HTML. Edit the inputs in `app/src/main/assets` and the TypeScript workspaces. Rebuild after changes. First launch offers optional Character Discovery. Bloom is the default counted guide. Wave is preserved. Classic selections migrate to Bloom.

Use a current browser or up-to-date Android System WebView. The app bundles both landscapes, its vector art and its fonts. Drones, nature sounds and cues are drawn on the phone. A bowl and an Om are bundled CC0 recordings, listed in Settings → Sound → Audio credits. Android supports vibration and optional local notifications, restored after reboot. Local storage holds your chosen character, time and comfort preferences, practice dates and path progress, your last rhythm and all completed sessions that fit local storage. Settings → Reset local data also clears older hold records.

## Character Discovery

Choose **Find my rhythm** for two quick taps on one screen, tap any of the six guides or **Choose a character** to browse them, or **Just breathe** for a guided minute. On the reveal, **Match my breath** follows two of your own breaths and starts the counts near them. They grow into the character’s full rhythm within a week. **Take 3 breaths** begins. To change it later, tap the brand or your portrait.

The ember records only the time between touch and release or two taps. Cancelling, leaving the screen or switching apps discards it. Your intention selects the suggested character, with the first prompt as a fallback. You can override it. The app saves no individual answers or ember samples. Your preferred daily time is saved for My Path.

**Follow easy counts** offers three in/out pairs lasting 18 to 36 seconds, depending on the character. Own pace and unsure use a gently moving guide with no countdown. Confirm when you have taken three breaths, or stop early without marking a completion. The first completed trial earns a Spark. Morning and Evening are optional local preferences with no notifications.

## Finding your way

Tap the brand or the main portrait for your profile, settings, history or a short guide. My Rhythm is for your own rhythm. Explore offers quick breaks and techniques. Both record completed practice without advancing the daily programme. All three areas share My Path → History. Optional post-session feelings stay local. Earlier sessions with unknown origin are labelled Earlier.

Tap the colour swatch in My Rhythm or use Settings → Display to choose five initial Bloom colours and the extra palettes earned at 3, 7 and 14 practice days. Opening these settings pauses your session. Settings → Sound has a background that swells with each breath, a blend of two, ten breath cues, voice and tradition choices, and vibration with three strengths plus Off. Actual amplitude varies by device. The Android validation card is in DEVICE_CHECK.md.

The Sanskrit words paired with each portrait are creative associations. They have no diagnostic meaning.

After your practice, tap Add a private reflection and save up to 400 characters in Journey. After day 21, Today rotates through seven short guides. Use Settings → Widget & daily reminders to add Quick Breath or choose local reminders around 8 am, 1 pm and 8 pm. Android controls widget placement and delivery.

My Path opens on Today. Choose **21 days** to see every day as a shield, or **Journey** for your totals, a 28-day calendar, your quiet pattern, a short Sunday letter and every past session. Near an hour you often practise, Today offers your usual technique in one tap. **Begin** starts at once with your usual length. The button beside it changes length and options. **Time & ritual** sets your daily moment. During a session, **Hide count** leaves only the guide. Pause to change the view or settings. Explore separates Quick breaks and Techniques. Swipe sideways between these views or tap their names. Swipe on the bottom bar to switch main tabs while idle. Drag down on a sheet heading to dismiss it, or use Close. Sound, vibration and display settings have their own groups.

For a private release check, read [Release review](RELEASE_REVIEW.md) and [Pilot guide](PILOT.md). The blank observation template contains no participant data.

## My Path and Explore

A saved character opens My Path. Choose one, five, twelve or twenty minutes. Review today’s plan, shorten it, skip settling or opt into a variation before you start. Longer sessions can include short sets with rest. Use **Use my own pace** during counted lessons to let go of the count. A stop before completion earns no credit.

The first finished trial or daily session earns day one. Completing a daily practice advances the path at most once per local date. Missed days cost nothing. Changing characters preserves progress. After 21 sessions you can start again and keep your practice history. One minute in Explore or My Rhythm counts toward practice days without advancing a lesson.

Open `#path`, `#studio` or `#explore` directly in the web build. A link such as `#practice=quiet-noise` opens a preview that waits for Begin. Explore offers one quiet minute, five short practices and five techniques. You can try counts once without changing your default. All eleven are available before discovery.

**Breathe together** in Explore makes a six-character invite for one of six hold-free practices. It holds the practice, length and start minute (`app/together.mts`). Each phone starts from its own clock, so there is no server, and a late friend joins at the right place until half time.

After practice, one tap shares a 1080 × 1920 card through Android’s chooser. There are cards for a session, a shield or cup, your week and your whole journey, each in Dusk or Dawn. **Preview or change style** also offers PNG download and link copy. Web sharing depends on browser support. Settings → Export my history saves a JSON file where you choose. Settings → Keep my progress controls Android’s own backup and saves or opens a copy locked with a password (`app/vault.mts`, `Kept.java`). Read [Privacy and safety](PRIVACY.md).

The original invitations and practice compiler are in `app/library.mts`. Local date and migration logic lives in `app/progress.mts`. Totals, the Sunday letter and the only words a card may carry are in `app/stats.mts`. `app/postcard.mts` paints the cards. The interface is in `app/src/main/assets/path.js`.

## First My Rhythm practice

1. Sit somewhere comfortable. Choose Settings → Practice → Follow easy counts to try **Sama Vṛtti** for ten gentle cycles, four seconds in and four seconds out. Stop if the timing feels uncomfortable. You can shorten the counts in **My Rhythm**.
2. Tap the practice title to choose a technique. Tap its description for instructions. Switch between Bloom, Orb and Wave during a counted practice. The moon dims the screen. The right opens My Rhythm before you begin and stops an active session.
3. Tap the centre to pause or resume. Swipe sideways on a counted guide to change views without pausing. Swipe up or down for volume. Tap the moon to dim, tap the dimmed screen to wake and tap the square to end. A second Back while paused asks before ending.
4. Open **My Path → Journey** for recent sessions or **Explore → Practice guide** for background and safety guidance. Settings includes sound, appearance, haptics, Sanskrit labels and a reduced-motion option. Quiet practice disables sound and humming. The system's reduced-motion preference takes priority.

A minute target includes the last full cycle. For example, a one-minute target in Anulom Vilom takes 64 seconds. On Android the session keeps guiding you with sound and vibration while the screen is off or another app is open. Pause, resume or end it from the notification or lock screen. Paused sessions stay there for an hour. In a browser, leaving the page pauses the timer. My Rhythm has four sliders in half-second steps: inhale 1 to 12 seconds, hold in 0 to 12, exhale 1 to 16 and hold out 0 to 10. Moving one starts a custom rhythm without technique-specific cues. Save up to 50 on this device, then begin them from My Rhythm, Explore or Today.

Holds are always your choice. Rhythms with holds start at four cycles and stop at 60 cycles or 30 minutes. **Step Down** moves a running session to an easier count. **Use my own pace** stops counts. Settings → Sound includes optional eyes-closed guidance.

## Android

The Quick Breath widget has three sizes: a small strip, a standard card and a tall one. It shows your character in a ring of 21 days. Tap the character for one slow breath on the home screen, four seconds in and six out. The gold button begins today’s practice, and Equal, Long out, Box and Calm 1m are one tap away. It follows the app’s light or dark theme and holds no notes, feelings or sessions. Choose a morning, midday or evening time for optional silent reminders. Android may delay them. Expand a reminder to defer it once. No network, exact alarm or storage permission is used.

Use a POSIX shell with JDK 21, Android SDK platform 36, build-tools 36.0.0, platform-tools and unzip. Set JAVA_HOME and ANDROID_HOME. Use a current Chromium browser in /usr/bin, set CHROMIUM_PATH to your browser executable, or install Playwright Chromium as in the checked-in workflow. After `npm ci`, run the full local and CI pipeline with the following command.

```sh
npm run check
```

This runs ESLint, strict TypeScript for new packages and app entry, a JavaScript check for rhythm.js, Gradle assembly and Android lint, Node unit checks, offline browser scenarios, an APK contents check, a static site build, link and metadata validation and a Chromium check of the one-minute preview and release links. Vite builds the shared code as a local script for the WebView. The Gradle pre-build task stages it together with the app assets. CI uses this same project. Run `npm run build` to rebuild an APK before running tests independently. Use `npm run build:web` followed by `npm test` for the browser and unit checks alone.

The debug package at `app/build/outputs/apk/debug/app-debug.apk` is labelled Prāṇātma Preview and uses `com.pranatma.app.preview`. The first Play application ID is `com.pranatma.app`. Earlier packages stay separate, including their on-device history. Independently built debug APKs may have different signing keys. Never distribute a debug APK as a release.

## Development

- `packages/core/clock.ts` owns monotonic elapsed time in milliseconds. `packages/device/browser.ts` isolates native and web callbacks. The app workspace exposes them through `app/factory.ts`. The breathing plan in `app/src/main/assets/rhythm.js` uses seconds.
- Widget IDs 0 and 1 and unsupported saved rhythms open an explanation and choices. IDs 2 through 6 select alternate nostrils, resonance, equal breath, long exhale and box breath respectively. All require Begin. Old session names remain in history.
- Browser tests simulate the Android bridge under offline Chromium. They cannot verify hardware haptics, real WebView compatibility or frame pacing.

- `guide.js` draws the orb texture on setup and theme changes. Bloom builds six folds using app/folds.mts and app/bloom.ts. The wave and both orbs sample the same breath curve. `app.js` drives sessions from absolute elapsed time. It skips missed cues after a frame delay.
- Before release, check on a physical phone with headphones and the widget. Verify the four alternate-nostril phases, audio interruptions, system back, vibration, background and resume, and reduced motion.
- [Research and design notes](RESEARCH.md) explain which elements are traditional, which are app choices and where to read further. Lora and DM Sans are bundled under the SIL Open Font License. See `app/src/main/assets/fonts`.

## The shield shelf

Open My Path → 21 days → My shelf. A new course day earns one of 21 shields, including the introductory trial if it counts as Day 1. Each week has its own metal: Spark is bronze, Flame is silver and Radiant is gold. Every day sets one more stone in the rim, and the seventh lights the crest. The final lesson adds the Constellation Cup. `app/medals.mts` draws every shield from an emblem, a tier, a metal and a colour, and the app saves nothing extra for them. Explore, My Rhythm and replays never advance the collection. Sharing a selected award is optional and shows only the award, course progress and a public link. Notes and feelings remain on the device.
