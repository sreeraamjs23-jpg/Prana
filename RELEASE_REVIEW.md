# Breathloom 1.8.1 · Release review

**Website live · Android store release pending.** The website and installable app are at https://breathloom.pearlypheasant65.chatgpt.site/ The test APK, unsigned bundle and private planning documents are excluded from that deployment. No participant has been enrolled and no store submission has been made. The exercise instructions, physical device behaviour and voluntary return rate remain unverified.

## Build evidence

The Android debug package is `com.prana.breath.preview`, code 10, minimum API 26 and target API 36. It is 1,387,694 bytes, up from 1,387,674 in Breathloom Preview 1.8. The same certificate signed both previews. The package name and increasing version code permit an upgrade rehearsal. This does not prove a physical install.

- APK SHA-256 for this build is `b3f9925192f5a52ffd858b6d9263d2659fa72695cc5844b297c9ce82a2287cce`.
- Preview signer SHA-256 is `9f52dbf4910b948dc0835d38126efba20210e8a79b1e73e114daf7260b57d8e9`. Keep debug signing material private. Production requires founder-controlled signing, a documented recovery plan and a separate signed release bundle. No release keys are in the source package.
- Android lint reports a newer Gradle version and the use of JavaScript in WebView. Review any upgrade independently. JavaScript runs the local player. The WebView blocks network loads, external navigation, arbitrary file access and content access. The native bridge accepts only single and double pulses at three bounded strengths.
- The packaged manifest requests vibration only. Backups and device transfer of app state are disabled. The exported launcher and widget accept bounded preset choices. A shortcut must never start a practice automatically.

The release bundle is a separate unsigned Android App Bundle. Never distribute the debug APK or upload the unsigned bundle to Play. Verify the publisher account, package ID, signing, store listing, app access and privacy contact. See LAUNCH.md for the web and app checklists.

## Materials and rights

The packaged fonts are Lora and DM Sans with SIL Open Font License 1.1 notices in `app/src/main/assets/fonts`. The studio synthesises cue sounds locally. Character and invitation art uses local SVG and Canvas. Dawn and dusk assets entered the repository in 6a7e8d3 and the existing launcher vector in 0d44361. Retain an ownership record for the visual assets and clear the brand name before launch. The reference recording and Kognitiv material are excluded.

The npm app depends on the local core and device workspaces. The source ZIP includes build tooling and its lockfile. Review notices for any release-time code and distribution channel. See RESEARCH.md for practice references. The six characters are original prompts. No diagnostic claims or endorsements have been cleared. Have a qualified pranayama teacher and clinician review counts, sides, humming, safety language and the own-pace alternative.

## Physical Android checklist · pending

Follow DEVICE_CHECK.md for detailed steps. Use a test phone and a disposable profile. Record model, Android version, System WebView version, display refresh rate, text scale and renderer. Do not collect a personal history or device identifier.

1. Install Breathloom Preview 1.8, choose a character, finish a trial and set an evening anchor. Select Wave. Install Breathloom Preview 1.8.1 over it without uninstalling. Compare the character, date count, history, anchor and Wave selection. Also test a clean install offline.
2. With TalkBack, open the library, choose a practice, pause and end. Check names, focus return, and phase announcements. Repeat at 200% text size, in landscape and with reduced motion. All swipe actions need a visible control.
3. Check vibration, optional sounds, stereo cues and quiet practice with headphones. Interrupt with a call, lock, home, widget and system Back. Require silence and no progress during pause. Resume only by deliberate action. Check stopping from the dimmed screen.
4. Warm up Bloom on a mid-range 60 Hz phone, record a 60-second frame trace and report p95 frame interval and longest app-caused pause. Target p95 under 20 ms and no app-caused pause over 50 ms. Compare all five Bloom colours and Wave on the same rhythm. Record the trace source and any missed turns.
5. Verify the local reset, re-open offline and confirm the practice history is gone. Repeat with storage unavailable. Record any defect by build, steps, expected result and actual behaviour.

## Pilot and decision

Read PILOT.md and use a private copy of PILOT_BLANK.csv. Report each of the two timed outcomes separately for five beginners, voluntary day-seven returns and unresolved discomfort. Do not count simulated browser sessions as participants. Any unresolved safety, pause, data loss or accessibility blocker blocks native release and requires review of the public site. A new release decision needs evidence from the device checks, reviews and pilot plus explicit founder approval.

## Verified in this workspace

All 86 automated checks passed, including 30 logic and Android contract checks, 51 offline browser scenarios, two APK checks and three website checks. A history regression test retained 122 sessions across reload, including a newly completed Studio practice and its optional feeling. The test suite covers phone and landscape layout, gesture cancellation, one-tap pause, Back, preset interruption, next-day refresh and intentional deletion. The offline upgrade rehearsal loaded each APK’s assets in turn at the same Chromium origin. A trial created through the 1.8 interface retained identical stored path, sessions and rhythm in 1.8.1. This tests web state continuity. No Android device was connected for native installation or performance measurements.
