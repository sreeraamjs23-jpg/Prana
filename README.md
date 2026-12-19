# Prāṇa

A free, offline breathing guide for Android and the browser. No accounts, subscriptions, remote services, advertising or analytics. Every rhythm, sound and visual is available to everyone.

## Try it

Open `index.html` from an extracted copy or run the following command from the repository root and visit [localhost](http://localhost:3000).

```sh
python3 -m http.server 3000 --directory app/src/main/assets
```

Use a current browser or up-to-date Android System WebView. The app bundles both landscapes, its vector art and its fonts. Audio is synthesised locally. Only vibration permission is requested on Android. Local storage holds preferences, your last rhythm, up to 100 completed sessions and 12 optional hold times. Clearing the app data removes them.

## First practice

1. Sit somewhere comfortable. Start with **Sama Vritti** for ten gentle cycles, four seconds in and four seconds out. Stop if the timing feels uncomfortable. You can shorten the counts in **Studio**.
2. Tap the practice title to choose a technique. Tap its description for instructions. The left control swaps the orb and scrolling wave. The right opens Studio before you begin and stops an active session.
3. Tap the centre to pause or resume. Hold it for two seconds to end. Double-tap to dim the guide, then tap to wake. Swipe up or down over the guide for volume.
4. Open **Practice** for your recent sessions, background and safety guidance. Settings includes sound, light mode, haptics, Sanskrit labels and a reduced-motion option. The system's reduced-motion preference takes priority.

A minute target includes the last full cycle. For example, a one-minute target in Anulom Vilom takes 64 seconds. Switching tabs or putting the app in the background pauses the timer. Slider edits create a custom four-phase rhythm without technique-specific cues.

## Android

Open the project in Android Studio with SDK 36 and JDK 17 or later. Run `./gradlew :app:assembleDebug` on Linux or macOS. The existing Build APK workflow uses its own API 34 build environment and packages the same source tree under `app/src/main`. Its artifact is named Prana-APK. The root HTML entry only forwards to the packaged UI. Old loose files outside the Android module are not build inputs.

The separate test APK is labelled Prāṇa Preview and uses `com.prana.breath.preview`. The repository retains the regular app ID `com.prana.breath`. Debug packages are for device testing. Keep a stable private signing key for a future public release.

## Development

- The practice definitions and clock math live in `app/src/main/assets/rhythm.js`. Run `node --test tests/rhythm.test.js` with Node 20 or newer.
- `guide.js` draws the orb texture on setup and theme changes. The wave and orb sample the same breath curve. `app.js` drives sessions from absolute elapsed time. It skips missed cues after a frame delay.
- Before release, check on a physical phone with headphones and the widget. Verify the four alternate-nostril phases, audio interruptions, system back, vibration, background and resume, and reduced motion.
- [Research and design notes](RESEARCH.md) explain which elements are traditional, which are app choices and where to read further. Lora and DM Sans are bundled under the SIL Open Font License. See `app/src/main/assets/fonts`.
