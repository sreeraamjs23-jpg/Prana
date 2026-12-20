# Pranatma · website release

- Published the reviewed website on 20 December 2026. All 19 pages on https://pranatma.com/ passed checks across three hosts. IndexNow accepted all 19 URLs. Google verification TXT is present. Google indexing status has not been independently verified.
- The apex is DNS-only. Cloudflare redirects proxied www with a 301. The launch signup Worker is live with D1 and rate limiting. Synthetic test record removed. No launch notifications sent. Keep kognitivlabs@gmail.com and @layarabreath. Alternate support and attribution are private only.
- Android target is December 2026. Web changes include eight playable guides, adjustable timer, animated Bloom, characters, 21-day preview, Android interface captures with sample data and updated film. Physical device validation and Play release remain separate.
- Read AGENTS.md and LAUNCH.md. Run npm run check and verify debug APK signatures. The Worker in site/edge.mjs uses a dedicated D1 binding and SIGNUP_LIMIT. It is separate from the static site. Browser signup tests use synthetic inputs only. No notification emails have been sent.
