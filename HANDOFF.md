# Prāṇa · milestone 3

Character Discovery is complete locally on feature/guided-pranayama. Pause for founder feedback and permission for milestone 4. No push or public release. Read AGENTS.md and its guides. In this Cloud workspace run `source ../work/m1/env.sh` if present for JDK and SDK setup. See README.md for portable setup.

- Preview 1.4 adds optional discovery, the six portraits, quiet and own-pace preferences and a three-breath trial using the existing player. Use #discover or #characters for direct entry. app/discovery.mts defines the matching rules, app/portraits.mts draws the art and app/src/main/assets/journey.js runs the flow. Keep ember timing and raw answers ephemeral.
- npm run check passed 22 unit/contract, 28 offline Chromium and 2 APK tests. Same signing certificate as 1.3. Android lint flags Gradle currency and JavaScript in the isolated WebView. Physical phone, TalkBack, hardware haptics and teacher review are pending.
- Next is Path and Explore. Migrate the version 1 path record, preserve spark as the first completed practice date and honour minutes, anchor and comfort choices. The three weekly themes are previews. Implement and test 126 invitations, daily continuity, five quick practices and optional private sharing previews. Never use a general session to advance a lesson.
