# Prāṇātma 2.1.0 · Release review

**Website live · Android store release pending.** The public guides and Android announcement are at https://pranatma.com/ The test APK, unsigned bundle and private planning documents are excluded from that deployment. No participant has been enrolled and no store submission has been made. The exercise instructions, physical device behaviour and voluntary return rate remain unverified.

## Build evidence

The Play candidate uses `com.pranatma.app`, version 2.2.1 (19), minimum API 26, target API 36. Debug uses `com.pranatma.app.preview`. This is a new package. Earlier installations and their private histories remain separate.

- The release kit contains the signed AAB, a universal device APK generated from that bundle, and separate private signing material. Never add them to this repository. Back up the upload key and its password separately. Let Google manage the app signing key. The distribution signature may differ from the sideload signature, so test from Play using a clean profile.
- Check eligibility before the first upload. [Google’s account requirements](https://support.google.com/googleplay/android-developer/answer/13634885) require an organization account for health apps. The [health app categories](https://support.google.com/googleplay/android-developer/answer/13996367) cover wellness tracking. Confirm the right enrollment with Play support. Declare the relaxation functionality accurately.
- Android lint reports a newer Gradle version and the use of JavaScript in WebView. Review any upgrade independently. JavaScript runs the local player. The WebView blocks network loads, external navigation, arbitrary file access and content access. The native bridge handles bounded vibration, sound checks, local reminder times and choices, widget pinning and export of a user-selected invitation. A private provider grants temporary read access to one PNG.
- The manifest requests Google Play billing, vibration, notification, boot, wake lock and media foreground service permissions. Google Play asks for a foreground service declaration under App content, with a description and a short video of a session continuing with the screen off. The reminder receiver is private and accepts only scheduled events, clock changes, boot and app upgrades. Android’s encrypted backup may carry one progress file. Check how the Data safety form treats it before release. The exported launcher and widget accept bounded preset choices. A shortcut must never start a practice automatically.

Gradle builds an unsigned bundle. The private candidate was signed separately and validated with bundletool. Never distribute the debug APK or upload the unsigned bundle to Play. Verify the publisher account, package ID, signing, store listing, app access and privacy contact. See LAUNCH.md for the web and app checklists.

## Materials and rights

The packaged fonts are Lora, DM Sans and Noto Serif and Sans subsets with SIL Open Font License 1.1 notices in `app/src/main/assets/fonts`. The studio synthesises cue sounds locally. Character and invitation art uses local SVG and Canvas. Dawn and dusk assets entered the repository in 6a7e8d3 and the lotus launcher vector was drawn for this release. Retain an ownership record for the visual assets and clear the brand name before launch. The reference recording and Kognitiv material are excluded.

The npm app depends on the local core and device workspaces. The source ZIP includes build tooling and its lockfile. Review notices for any release-time code and distribution channel. See RESEARCH.md for practice references. The six characters are original prompts. No diagnostic claims or endorsements have been cleared. Have a qualified pranayama teacher and clinician review counts, sides, humming, safety language and the own-pace alternative.

## Physical Android checklist · pending

Follow DEVICE_CHECK.md for detailed steps. Use a test phone and a disposable profile. Record model, Android version, System WebView version, display refresh rate, text scale and renderer. Do not collect a personal history or device identifier.

1. Launch offline. Choose a character, finish a trial and set an evening anchor. Select Wave. Reopen from each long-press shortcut and the widget. Revisit a Studio recipe and a completed lesson. Verify that no shortcut discards an active practice and no replay advances a lesson.
2. With TalkBack, open the library, choose a practice, pause and end. Check names, focus return, and phase announcements. Repeat at 200% text size, in landscape and with reduced motion. All swipe actions need a visible control.
3. Check vibration, optional sounds, stereo cues and quiet practice with headphones. Interrupt with a call, lock, home, widget and system Back. Require silence and no progress during pause. Resume only by deliberate action. Check stopping from the dimmed screen.
4. Warm up Bloom on a mid-range 60 Hz phone, record a 60-second frame trace and report p95 frame interval and longest app-caused pause. Target p95 under 20 ms and no app-caused pause over 50 ms. Compare all five Bloom colours and Wave on the same rhythm. Record the trace source and any missed turns.
5. Verify the local reset, re-open offline and confirm the practice history is gone. Repeat with storage unavailable. Record any defect by build, steps, expected result and actual behaviour.

## Pilot and decision

Read PILOT.md and use a private copy of PILOT_BLANK.csv. Report each of the two timed outcomes separately for five beginners, voluntary day-seven returns and unresolved discomfort. Do not count simulated browser sessions as participants. Any unresolved safety, pause, data loss or accessibility blocker blocks native release and requires review of the public site. A new release decision needs evidence from the device checks, reviews and pilot plus explicit founder approval.

## Verified in this workspace

All 112 automated checks passed, including 35 logic and Android contract checks, 62 offline browser scenarios, two APK checks and 13 website checks. A history regression test retained 122 sessions across reload, including a newly completed Studio practice and its optional feeling. The test suite covers phone and landscape layout, gesture cancellation, one-tap pause, Back, preset interruption, next-day refresh and intentional deletion. The earlier web upgrade rehearsal covered the previous branding. No physical Android installation or performance measurement has been completed.

## Final checks · 30 December 2026

254 tests, lint, types, Android lint and both builds pass. The debug APK is 3.3 MB and the release bundle 3.2 MB. The player opens on Chromium 83 and 92. No known dependency advisories. Six permissions, none for the internet.

Every main screen was opened at 320×568, 390×844, 844×390, 800×1280 and 1280×800, with text at 100, 150 and 200 percent. Controls stay on screen. On the smallest phone at 200 percent, the pause labels and Begin practice are still crowded. With the CPU slowed four times, median script time per frame was 3.8 ms for Bloom, 1.7 for Wave and 1.3 for Orb.

Nothing here replaces a real phone. Still open: background playback, haptics, widgets, reminders, TalkBack, a Google backup and restore, and the Vivo Y31 5G startup.
