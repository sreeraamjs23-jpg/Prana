# Free App Factory · working agreement

Read TASTE.md, FACTORY_BLUEPRINT.md and REFERENCE_REPOS.md at the start of each task. Read HANDOFF.md for the last verified state. Only this instruction file is assumed to load automatically. Keep all five together under 28 KiB (28,672 bytes). Keep the handoff short and replace stale facts.

## Decision rights

- The founder owns taste, product direction, scope exceptions, publication and spending. Exercise engineering judgment. Point out tradeoffs and recommend a decision. Ask only when a material choice remains. Aim for a two-hour weekly founder budget.
- The design is pending until the founder explicitly says `APPROVED` for this blueprint. Before then limit work to research, planning and validating the existing baseline. After approval start with the shared core. Pause after **each** milestone for one taste check and permission to continue.
- Three V1 features per app. A fourth needs an explicit override. All features free forever. Infrastructure ceiling $0/month. Never start trials, add billing, require accounts, transmit private data, publish or push without authorization.
- Verify the current worktree, tools, commands, paths, versions, licenses and source claims. Preserve unrelated changes. No automatic repo-wide migrations. A feature branch is not a release.

## Small verifiable changes

Use the analysis, UX, architecture and acceptance sections of the blueprint as the BMAD handoff. Use Superpowers' design approval, small plans, test-first changes and review discipline. External plugins are optional. Keep decisions in the repo.

1. Identify one visible outcome, its failure modes, files and test. Establish a green baseline.
2. Write the smallest failing regression test or smoke check first. Confirm it fails for the intended missing behavior. Only implement the fix for that red test. Any unrelated failure blocks progress. Re-run to green before refactoring or continuing.
3. Run lint, typecheck, build and tests. Stop on the first failure. Fix and rerun before proceeding, or report the exact command and error. Never treat an unrun check as green. Include real terminal output with each milestone.
4. Inspect the diff against the blueprint, TASTE.md, accessibility, privacy, motion and clinical boundaries. Resolve critical and important findings, then repeat checks. Review separately for spec coverage and code quality.
5. Report shipped paths and passing checks, proactive improvements, one specific taste check and an exact next prompt. Update HANDOFF.md for long sessions.

## Commands verified against the pre-factory checkout

Run in the Prana repository with Node and the sibling Cloud work directory available. Stop if prerequisites differ. These transitional commands cover a narrow lint set, the pure JS timeline typecheck, the existing API 34 **preview** build, tests and signature. The build refreshes the private preview APK. Never publish it as a release.

```sh
set -e
git status -sb
../work/phase2/node_modules/.bin/eslint --no-config-lookup --rule 'no-unreachable:error' --rule 'no-constant-condition:error' --rule 'no-dupe-keys:error' app/src/main/assets/*.js tests/*.js
../work/phase2/node_modules/.bin/tsc --allowJs --checkJs --strict false --noEmit --skipLibCheck --target es2022 --module nodenext --types node --typeRoots ../work/phase2/node_modules/@types app/src/main/assets/rhythm.js
(cd ../work && bash apk.sh)
node --test tests/rhythm.test.js
../work/android-14/apksigner verify --verbose ../work/preview/downloads/Prana.apk
git diff --check
wc -c AGENTS.md TASTE.md REFERENCE_REPOS.md FACTORY_BLUEPRINT.md HANDOFF.md
```

The scratch tooling lives outside Git. The current project has no root npm scripts. In milestone 1 turn these checks into pinned, portable workspace scripts, including strict TypeScript checks on new code, Android lint, WebView smoke coverage and a reproducible Android build. Replace the above commands only after executing their replacements. Do not claim API 36 parity from the API 34 preview. Read app/build.gradle and .github/workflows/build.yml for the mismatch.

## Security and release gates

- Default offline. Review permissions, exported Android components, intents, WebView navigation and native bridge inputs. Only trusted packaged content can call native methods. Validate stored data and incoming links with bounded schemas and safe fallbacks. Reject unexpected origins, unsafe timers and malformed numbers.
- Test denied storage, missing sound/haptics, offline cold start, restore, interruption, rotation and deletion. No secrets, keys, personal state, raw quiz answers, telemetry or third-party scripts in artifacts. Inspect dependencies, notices and built contents. Check source and packaged assets match.
- Release requires a real Android device check, documented signing ownership, appropriate practice review and explicit founder consent. Report any unverified items plainly.
