# Breathloom · milestone 5 private candidate

1.8 (9) on feature/guided-pranayama, previously Layāra 1.7. Read AGENTS.md and linked guides. No push, public deployment, user outreach or spending. No domain, trademark or signing clearance. Use source ../work/m1/env.sh if present here. See README.md for portable setup.

- site/build.mjs creates 15 public pages, a sitemap and an installable offline player in build/site/app. SITE_URL defaults to the proposed GitHub Pages project URL. Rebuild for other hosts. See LAUNCH.md. Never expose preview downloads or upload the source as the site.
- The one-minute home player uses SessionClock and Bloom, records completed sessions under Studio and respects pacing and reduced motion. Three app areas share History. No cloud sync. Previous same-origin browser data persists. New hosts and installations do not share records.
- npm run check covers 30 unit, 51 app browser, 2 APK and 2 site tests. The debug preview and production bundle have distinct package IDs. The AAB is unsigned. The two Android lint warnings concern Gradle currency and JS in the offline WebView.
- DEVICE_CHECK.md and RELEASE_REVIEW.md cover physical upgrade, safety, signing and pilot gates. No phone connected. No pilot enrolment. Finish independent teacher and clinical reviews. Obtain founder approval for recruitment and publication.
