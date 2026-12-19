# Prāṇa · after milestone 1

The founder approved the Phase 2 blueprint. Factory Core is complete locally on `feature/guided-pranayama`. Pause for feedback and permission before milestone 2. No push or public release.

- Read AGENTS.md and the three linked guides. Reuse the npm workspaces, TypeScript clock, device adapter and Gradle API 36 build. In this Cloud workspace, `source ../work/m1/env.sh` from the checkout sets up the isolated JDK and SDK if that file still exists. Normal setup is in README.md.
- Clean source checks passed with 15 unit/contract, four offline Chromium and two APK tests. Android lint reports Gradle currency and JavaScript-enabled WebView warnings. API 33+ uses a back dispatcher with a narrow lint exception on the legacy callback. No physical phone or remote CI run yet.
- Classic matched 12 baseline frames. Old hold shortcuts now wait for explicit start. Milestone 2 must still migrate legacy presets and saved settings, then compare Bloom, Classic and Wave without changing the clock. The founder wants moving folds and light, not simple scaling. No onboarding work until milestone 3.
