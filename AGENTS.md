# Free App Factory · working agreement

Read TASTE.md, FACTORY_BLUEPRINT.md and REFERENCE_REPOS.md at the start of each task. Read HANDOFF.md for the last verified state. Only this instruction file is assumed to load automatically. Keep all five together under 28 KiB (28,672 bytes). Keep the handoff short and replace stale facts.

## Decision rights

- The founder owns taste, product direction, scope exceptions, publication and spending. Exercise engineering judgment. Point out tradeoffs and recommend a decision. Ask only when a material choice remains. Aim for a two-hour weekly founder budget.
- The founder approved the blueprint. Only execute the current authorized milestone. Pause after **each** milestone for one taste check and permission to continue.
- Three V1 features per app. A fourth needs an explicit override. Everything free on 30 December 2026 stays free. The one sale is `lifetime_paths`, once, for every path. Never add subscriptions, timed trials, urgency or guilt. Infrastructure ceiling $0/month. Never require accounts, transmit private data, publish or push without authorization.
- Verify the current worktree, tools, commands, paths, versions, licenses and source claims. Preserve unrelated changes. No automatic repo-wide migrations. A feature branch is not a release.

## Small verifiable changes

Use the analysis, UX, architecture and acceptance sections of the blueprint as the BMAD handoff. Use Superpowers' design approval, small plans, test-first changes and review discipline. External plugins are optional. Keep decisions in the repo.

1. Identify one visible outcome, its failure modes, files and test. Establish a green baseline.
2. Write the smallest failing regression test or smoke check first. Confirm it fails for the intended missing behavior. Only implement the fix for that red test. Any unrelated failure blocks progress. Re-run to green before refactoring or continuing.
3. Run lint, typecheck, build and tests. Stop on the first failure. Fix and rerun before proceeding, or report the exact command and error. Never treat an unrun check as green. Include real terminal output with each milestone.
4. Inspect the diff against the blueprint, TASTE.md, accessibility, privacy, motion and clinical boundaries. Resolve critical and important findings, then repeat checks. Review separately for spec coverage and code quality.
5. Report shipped paths and passing checks, proactive improvements, one specific taste check and an exact next prompt. Update HANDOFF.md for long sessions.

## Verified Factory Core checks

Use a POSIX shell, Node 24, npm, JDK 21, unzip, Android SDK platform 36, build-tools 36.0.0 and platform-tools. Set JAVA_HOME and ANDROID_HOME and put the build tools on PATH. Set CHROMIUM_PATH if Chromium is outside /usr/bin and the Playwright cache. Use the committed Gradle wrapper.

```sh
set -e
git status -sb
npm ci
npm run check
apksigner verify --verbose app/build/outputs/apk/debug/app-debug.apk
git diff --check
wc -c AGENTS.md TASTE.md REFERENCE_REPOS.md FACTORY_BLUEPRINT.md HANDOFF.md
```

`npm run check` runs `npm run lint`, `npm run typecheck`, `npm run build`, `npm test`, then `npm run test:apk`. The Android build runs `npm run build:web` via Gradle and performs Android lint. Tests use Node and offline headless Chromium with an Android bridge simulation. Strict typing covers the TS workspace, with a separate JS check for rhythm.js. The browser suite is not a physical WebView test. Use the same pipeline in CI. Never deploy preview keys.

## Security and release gates

- Default offline. Review permissions, exported Android components, intents, WebView navigation and native bridge inputs. Only trusted packaged content can call native methods. Validate stored data and incoming links with bounded schemas and safe fallbacks. Reject unexpected origins, unsafe timers and malformed numbers.
- Test denied storage, missing sound/haptics, offline cold start, restore, interruption, rotation and deletion. No secrets, keys, personal state, raw quiz answers, telemetry or third-party scripts in artifacts. Inspect dependencies, notices and built contents. Check source and packaged assets match.
- Release requires a real Android device check, documented signing ownership, appropriate practice review and explicit founder consent. Report any unverified items plainly.
