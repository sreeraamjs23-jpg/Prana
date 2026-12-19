# Prāṇa · milestone 2

The Living Orb is complete locally on feature/guided-pranayama. Pause for taste feedback and permission for milestone 3. No push or public release. Read AGENTS.md and its guides. In this Cloud workspace, run `source ../work/m1/env.sh` from the checkout if available for JDK and SDK setup. See README.md for the portable setup.

- Preview 1.3 defaults to Bloom on fresh installs. Keep legacy choices. app/folds.mts and app/bloom.ts own the geometry and canvas. The existing clock drives all three views, cues and progress. Custom counts span 3–6 seconds. Old widget IDs 0 and 1 open a choice. All starts are explicit.
- npm run check passed 18 unit/contract, 14 offline Chromium and 2 APK tests. Same signing certificate as 1.2. Android lint flags Gradle currency and JavaScript in the isolated WebView. Headless Chromium 156, 390 × 844 at 2×, 60 s after warmup, p95 16.8 ms, two frame gaps over 50 ms. Physical Android, TalkBack and device audio/haptics remain unverified.
- Next is optional character discovery. Implement self-paced and quiet choices across the player, skips, a non-diagnostic ember, six original portraits and the three-breath trial. Keep the full path and Explore for milestone 4.
