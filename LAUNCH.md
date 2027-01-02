# Prāṇātma · launch guide

**Release status**
The public site at https://pranatma.com/ contains the adjustable timer, eight playable guides and short film. The /app/ page announces Prāṇātma for Android. Replace it with the verified Google Play destination after the listing goes live.

## 1 · Public address

Use https://pranatma.com/ in release posts. The address is the default for canonical URLs, metadata, sitemap and share links. Reuse Sites project appgprj_6b276ba6d7288191a4c4933afd8aacd5 for updates. Check name rights before commercial use. Cloudflare manages the domain. Both pranatma.com and www.pranatma.com are attached to this project.

On a different host, set SITE_URL to the final HTTPS base, including any subdirectory, before building. Never use the private preview as the canonical address.

## 2 · Prepare only the public files

The prebuilt website ZIP contains the contents of `build/site`. Use that folder alone as the static site root. Never upload the full source, the private downloads folder, a signing key, the test APK or the unsigned bundle as website files.

To rebuild from source, use Node 24 and Chromium as described in README.md. Use the full check for any source change. For a different domain, export SITE_URL before running either build. The following shell commands use the live default.

```sh
export SITE_URL=https://pranatma.com/
npm ci
npm run build:site
node --test tests/site.mjs
```

If the founder later requests a move to GitHub Pages, put the extracted files, including .nojekyll, at the root of a dedicated publishing branch. In Settings → Pages, select Deploy from a branch and that branch’s root. Keep the source branch intact. If using an existing Pages site, back it up and check for a custom domain before replacing anything. Use HTTPS. A server must serve index.html for directory URLs, the correct JavaScript MIME type. Avoid rewriting missing assets to the homepage.

## 3 · Follow-up checks

- Confirm the practice guidance with a pranayama teacher and clinician. Complete DEVICE_CHECK.md and the approved usability pilot. Keep all records anonymous. Clear artwork rights and confirm privacy contact details and hosting disclosures for the live site. Obtain separate Android release approval.
- On the chosen host check the home page, an exercise, /app/, /privacy/ and /safety/ under the chosen base. Check both phone orientations. Test the one-minute preview, pause, the Play announcement, platform links and the legacy /install/ redirect. Try keyboard navigation and large text. Site visitors must always be able to stop.
- Submit the deployed sitemap.xml in a verified Search Console property and Bing Webmaster Tools. Inspect the live canonical and rendered HTML for home and one guide. Test structured data with Schema.org Validator. On a project subpath only the origin’s /robots.txt controls crawlers. The project sitemap can be submitted directly. Search position, answer citations and rich results are never guaranteed.

### Search and profile updates

- Keep the apex DNS-only and www proxied for the Cloudflare 301 redirect. Keep verification records in place for future renewals. Confirm HTTPS on both hosts after changes.
- Set SITE_URL for the new production build and change the default origin and regression check together. Confirm /robots.txt, /sitemap.xml, /llms.txt, /llms-full.txt, share links and every canonical URL on the final host. The plain text comes from the public HTML. The new sitemap covers 19 pages including the Play announcement.
- To verify a URL-prefix property in Google Search Console, supply the public HTML tag's content value as GOOGLE_SITE_VERIFICATION at build time. Keep that value in future builds. A DNS-verified Domain property needs no HTML tag. Use URL Inspection and the Page indexing report to separate discovery from ranking.
- In Search Console, add pranatma.com as a Domain property. Use Google's exact public TXT value at the root in Cloudflare. After verification, submit https://pranatma.com/sitemap.xml and inspect the homepage, /breathing-timer/ and /alternate-nostril-breathing/. Compare clicks, impressions and search queries for each page over successive 28-day windows. No tracking script is needed.
- The production build writes the public verification value in site/indexnow.txt to the matching filename at the domain root. After publishing, check the file and the updated pages over HTTPS. Send only changed canonical URLs to https://api.indexnow.org/indexnow following https://www.indexnow.org/documentation. A received notification does not establish indexing or rank. Google verification is separate.
- Keep the film transcript and captions in sync. When replacing the actual video, update its publication date and duration in site/build.mjs. The public contact is kognitivlabs@gmail.com.
- The @layarabreath profiles are in site/discovery.mjs. Those addresses drive the footer, channel page and site identity metadata. The founder's personal Substack link stays separate from brand identity.

## 4 · Android is a separate release

The test APK installs as com.pranatma.app.preview. Keep it for device validation. The release bundle uses com.pranatma.app, code 18. Confirm application ID ownership and version code availability in the intended Play account. Confirm Play eligibility, any required testing track and fees before proceeding. No paid services have been authorised.

```sh
./gradlew --project-cache-dir .gradle/factory :app:bundleRelease :app:lintRelease --console=plain
```

The generated app-release.aab is unsigned. Use your own protected upload key and documented recovery process, then verify the signed bundle and test the Play-delivered build before production. Do not send credentials in chat or commit them to source. Complete store disclosures for privacy, health, data safety, content rating and support. Release only after the checks in RELEASE_REVIEW.md and explicit approval.

### Prāṇātma Plus

1. Upload the signed 2.3.0 (20) bundle to internal testing first. Play Console offers products only once a build with billing is there.
2. Play Console → Monetise with Play → Products → One-time products → Create. Product ID `lifetime_paths`, exactly, because it can never be changed. Name it "Prāṇātma Plus, for life".
3. Monetise with Play → Products → Subscriptions → Create. Product ID `premium_yearly`, exactly. Add one auto-renewing base plan, ID `yearly`, billed every year. Add no trial or introductory offer: the app shows only the full price. Name it "Prāṇātma Plus, yearly".
   Founder's launch prices: $9.99 a year and $24.99 for life in the United States, ₹299 a year and ₹799 for life in India. Set other countries by hand. Google converts currency, not buying power. The app reads every price from Google Play. Activate both.
4. A payments profile is needed before anything can be sold. On a personal account Google shows the seller's name and address.
5. Add your own address under Settings → Licence testing, install from the internal test link and buy with the test card. Check the purchase, a declined card, Restore my purchase after a reinstall, and flight mode afterwards. Refund the order and open Plus again: it should close.
   For the yearly plan, test renewal, cancelling (Plus stays until the paid time ends), a declined renewal and expiry. Nothing practised may disappear. Then buy for life while the yearly plan runs: the app must ask you to cancel the yearly plan in Google Play.
6. Tick "contains in-app purchases" and subscriptions wherever the store listing or content rating asks.

## 5 · Launch kit

Use the [25-second vertical film](https://pranatma.com/pranatma.mp4), [poster](https://pranatma.com/film-cover.jpg) and [English captions](https://pranatma.com/captions.vtt). Set the first profile link on Instagram and YouTube to [Try the one-minute breathing timer](https://pranatma.com/breathing-timer/). Keep the Google Play announcement separate until the listing is public.

### Instagram Reel

> Does a long exhale feel like work? Let the next breath come on its own.
>
> Follow the light for two breaths, or ignore the count. If it feels uncomfortable, stop.
>
> I built Prāṇātma so you can take a minute without signing up. Try the timer in my bio and choose “My own pace” if you prefer breathing without a count.

### YouTube Short

**Two gentle breaths in 25 seconds | A free breathing exercise**

> Sit somewhere comfortable. Follow the light as it opens and closes. Keep the breath easy and stop if you feel uncomfortable.
>
> Try the one-minute breathing timer from the first link on this channel. You can use it in your browser without an account.

### X

> I built a breathing timer that lets you drop the count mid-breath. Tap “Own pace” and the clock keeps going while you breathe naturally.
>
> Try it for one minute. Free, no login.
>
> https://pranatma.com/breathing-timer/

### Substack

**What happens to the last four seconds?**

> A minute fits ten breaths if you count three seconds in and three out. Add one second to each exhale and something interesting happens. Eight breaths take 56 seconds. The timer has four seconds left.
>
> Starting another inhale would mean cutting off the next exhale. So Prāṇātma lets the counts disappear. You spend the last few seconds breathing however you like.
>
> You can [try the longer exhale](https://pranatma.com/breathing-timer/) by choosing three seconds in and four out. If the count gets in your way, switch to your own pace. Stop if you feel uncomfortable.
>
> If you tried the timer, when did you stop looking at the numbers?

### What to measure

Compare outbound profile clicks and saves in each platform’s own reports. In Search Console, compare the timer and the individual guides by query. Record the first reporting date before comparing periods. If people search for a specific technique, share the [alternate nostril instructions](https://pranatma.com/alternate-nostril-breathing/) or the [humming bee guide](https://pranatma.com/humming-bee-breath/) directly.

## 6 · December 2026 release

The website is public. The Android app remains in prelaunch. Retain the current support address and public profile links until the founder approves changes.

The website build has 19 canonical pages, including /terms/. Its sample Android history is fictional. The four captures use the bundled app interface in Chromium. The sample day selector reads the app’s actual lesson prompts. Try a minute opens a short version of the suggested rhythm. It does not log a lesson or award credit.

### Notification list and redirect

- The private preview short-circuits form submission before the network. No address is retained there. The submit handler sends a request only on the canonical host. The static site alone cannot run the signup handler.
- The pranatma-launch Worker serves launch.pranatma.com/notify. Its DB binding uses the dedicated pranatma-launch D1 database with site/launch.sql. SIGNUP_LIMIT enforces five requests per minute per IP per location. Updating the static site does not update site/edge.mjs on the Worker. Test preflight, validation, duplicates and failure handling when changing either side. Never add subscribers to the repository.
- The Cloudflare redirect rule handles www with a 301 preserving the path and query. The Worker’s 308 fallback is not the active redirect. Keep the apex unproxied. To revert the redirect, restore the existing www CNAME to DNS-only and check both aliases.
- The list is for one launch notice. It sends no automatic mail. Confirm sending arrangements and a working removal inbox before opening signups. Delete opt-outs on request. Erase the list within 30 days of launch notification or cancellation. Check that this is reflected in the final privacy policy.
