# Prāṇa · milestone 5 in progress

Private preview 1.6, code 7, on feature/guided-pranayama. No push, public release, contact, paid services or analytics. Read AGENTS.md and linked guides. In this workspace use source ../work/m1/env.sh if present. See README.md for portable setup.

- The three V1 features remain. Today, 21 days, History, Explore groups, guide and settings are separate. app/src/main/assets/app.js handles swipes, immediate tap to pause, sheet dismissal and deliberate session exit. MainActivity forwards bounded widget IDs without reloading a running WebView.
- npm run check passed 29 unit/contract, 46 offline browser and 2 APK checks. Signature verified and matches 1.5. In Chromium, loading both APKs’ web assets at one origin preserved a real test profile, history and rhythm. Android lint flags Gradle currency and JavaScript in the isolated WebView. No Android device attached.
- Keep milestone 5 open. See RELEASE_REVIEW.md for native upgrade, 60-second frame trace, TalkBack, haptics, safety review and signing gates. PILOT.md and PILOT_BLANK.csv are a private seven-day protocol and empty template. No people enrolled or observed. Never commit responses. Complete the reviews and obtain founder permission before recruitment. Publication needs separate authorization.
