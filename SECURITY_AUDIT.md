# Prāṇātma · security and code audit

30 December 2026 · version 2.1.2 (17) · Android app, web player, website, signup Worker and CI

No critical or high finding. The app has no `INTERNET` permission, asked for three permissions at the time (screen-off practice later added three for its media service), and showed no way for one user's data to reach another person. This was a source review with automated tests, organised by OWASP MASVS v2 area. No physical phone, live website or deployed Worker was tested.

## Fixed

| # | Severity | Where | Finding | Fix |
| --- | --- | --- | --- | --- |
| 1 | Medium | `app/vite.config.ts` | The player had no content security policy. Any future markup injection could have run beside the native Android bridge. A test handler did run. No current route to inject markup was found. | The build adds a policy that allows only the hashes of the app's own scripts, and no connections. |
| 2 | Low | `MainActivity.java`, `onActivityResult` | Saving a card wrote to whatever address the answering app returned. A hostile file picker could return a `file:` path inside the app's private storage and overwrite a file with the image. | Only `content:` addresses are accepted. |
| 3 | Low | `CardProvider.java`, `app.js` reset | Shared cards (character, path day) stayed in the app cache until the next export, and Reset local data left them behind. | Expired cards are removed at startup. Reset removes them all through a new `clearCards` bridge method that takes no input. |
| 4 | Low | `MainActivity.java`, `preset` and `section` | Another app could open the player with an extra Android cannot decode, which throws and closes the app. | Unreadable extras are treated as a normal launch. |
| 5 | Low | `app.js`, history loading | A corrupt duration such as `1e308` made History show `Infinity:NaN`. | Durations over 31 days are ignored on load. |
| 6 | Low | `.github/workflows/build.yml` | Actions used movable version tags, and the checkout kept its token on disk. | Pinned to commit SHAs, token not kept, 30 minute limit. |
| 7 | Low | `site/build.mjs` | Website pages had no content security policy. | Same-origin scripts only. The launch list is the one allowed connection. |
| 8 | Low | `package-lock.json` | `minimatch` 11.0.19, a lint-only dependency, had a moderate advisory (GHSA-p9q2-3w37-w9wr). | Updated to 11.0.31. `npm audit` reports 0. It never shipped in the app. |

Findings 2, 3 (native half) and 4 are checked by source contract tests and a successful compile. They have not been exercised on a device.

## Checked, no change needed

- **Exported components.** Only the launcher activity and the widget receiver are exported. Presets and sections are allowlisted and nothing auto-starts. The reminder receiver and card provider are private.
- **History export.** `saveHistory` accepts at most 6,000,000 characters, holds them in memory only and writes to the `content:` address the person picks. A file path is refused.
- **Invites.** `shareInvite` takes at most 400 characters and opens Android’s chooser. A typed code is reduced to six known letters, checked with a checksum and matched against a fixed list of hold-free practices. It never starts anything without a person on the waiting screen.
- **PendingIntents** are explicit and immutable. **CardProvider** accepts one UUID file name, is read-only and needs a per-URI grant.
- **WebView.** File access, content access and network loads are off. Navigation is refused except a tapped link to the privacy policy, which opens in the browser. Renderer loss has a bounded recovery.
- **Bridge inputs** are bounded: pulse names, reminder windows, routine choices, card size and PNG prefix.
- **Backups** carry only `files/backup/progress.json`, never the WebView’s storage, preferences or cards. Cloud backup requires client-side encryption and Android 8 is excluded. A restored or opened copy is size-limited, keeps only known keys and passes every load check again. Locked copies use AES-256-GCM with a fresh salt and 600,000 PBKDF2 rounds. `openCopy` reads only `content:` addresses. No logging calls. The release build is not debuggable. Compile and target SDK are 36.
- **`innerHTML`.** Every use was traced. Dynamic values are app constants, numbers or locale dates. Notes, saved rhythm labels and other stored text already use `textContent`. A new test loads hostile markup into every stored text field.
- **Storage.** Wrong types, `__proto__` keys, negative and oversized values, and denied storage all open safely. Timers reject non-finite input.
- **Secrets.** No key files in any commit and no matches for common key formats across history. `site/indexnow.txt` is a public verification value by design. The Gradle wrapper matches the official checksum.
- **Signup Worker.** Exact origin, 1 KB body limit, bound SQL, rate limit. Source only.

## Clean-up

- Removed 9 unused selectors from `style.css`, the unused `check` icon, the `TODO` in `factory.ts` and stale notes in AGENTS.md and LAUNCH.md. A test now fails if an unused style or icon returns.
- **Appearance is unchanged.** All 731 live style rules are identical and in the same order. In a serial run at 320 px dark, 18 of 18 views matched to the pixel. Runs over 4 sizes and both themes had scattered mismatches, which the old build also shows against itself. Six website pages matched exactly.
- The built player opens on Chromium 83 and 92 with the new policy.

## Open

| Item | Severity | Recommendation |
| --- | --- | --- |
| Real phone check | Release gate | Startup under the new policy on the Vivo Y31, plus card save, share and reset. |
| `@layarabreath` links on the website | Owner decision | These are the live Instagram, YouTube and X addresses, not leftovers. Rename the profiles first, then change `site/discovery.mjs`, `site/build.mjs` and `tests/site.mjs` together. |
| Clickjacking and HSTS on the website | Low | `frame-ancestors` and HSTS need response headers from the host. A page cannot set them. |
| R8 is off for release | Info | The Java code is small and holds no secrets. Turn it on only with a device test, because the bridge must keep its method names. |
| Activity never destroys its WebView | Low | Add `onDestroy` clean-up with a device test. |
| Google Play Billing 9.2.1 | Added in 2.2.0 | The only library. Its log transport is excluded and `INTERNET` is removed in the manifest, checked on the built APK. Ownership is a local yes or no, so a rooted phone can fake it. With no server that is accepted. |
| Gradle dependency verification | Done in 2.2.0 | `gradle/verification-metadata.xml` pins every build file by SHA-256. After changing a version, run the build with `--write-verification-metadata sha256` and review the diff. |
| Large shared scripts (`app.js`, 1,438 lines) | Maintainability | Split each part when its own milestone changes it. |
| Unreachable "How much room do you have today?" question, unread `hasSelectedCharacter` flag | Maintainability | Remove with the onboarding work. A test reads the flag. |
| Safety caution repeated in `rhythm.js`, `journey.js` and `index.html` | Maintainability | Share one source when the copy is rewritten. |
| RELEASE_REVIEW.md and PRIVACY.md still name 2.1.0 | Docs | Refresh with the next signed build. |

## Evidence

`npm run lint`, `npm run typecheck`, `npm run build` (with Android lint) and all test suites passed: 129 tests, up from 119. The 10 new tests failed before the fixes. `assembleRelease`, `lintRelease`, `apksigner verify` and `git diff --check` passed.
