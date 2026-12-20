# Breathloom · launch guide

**Release status**
Breathloom is public at https://breathloom.pearlypheasant65.chatgpt.site/ The installable web app is at https://breathloom.pearlypheasant65.chatgpt.site/app/. The website hosts the short film. The Android testing APK and unsigned app bundle remain private. No app store submission or social account creation has occurred.

## 1 · Public address

Use the current Sites address in release posts. The address is the default for canonical URLs, metadata, sitemap and share links. Reuse Sites project appgprj_6b276ba6d7288191a4c4933afd8aacd5 for updates. Check name rights before commercial use. The founder has purchased a domain. Confirm the exact hostname and DNS provider before switching public links. Trademark clearance is pending.

On a different host, set SITE_URL to the final HTTPS base, including any subdirectory, before building. Never use the private preview as the canonical address. The same origin should serve the website and app. Moving to a new host will create a separate browser history.

## 2 · Prepare only the public files

The prebuilt website ZIP contains the contents of `build/site`. Use that folder alone as the static site root. Never upload the full source, the private downloads folder, a signing key, the test APK or the unsigned bundle as website files.

To rebuild from source, use Node 24 and Chromium as described in README.md. Use the full check for any source change. For a different domain, export SITE_URL before running either build. The following shell commands use the live default.

```sh
export SITE_URL=https://breathloom.pearlypheasant65.chatgpt.site/
npm ci
npm run build:site
node --test tests/site.mjs
```

If the founder later requests a move to GitHub Pages, put the extracted files, including .nojekyll, at the root of a dedicated publishing branch. In Settings → Pages, select Deploy from a branch and that branch’s root. Keep the source branch intact. If using an existing Pages site, back it up and check for a custom domain before replacing anything. Use HTTPS. A server must serve index.html for directory URLs, the correct JavaScript MIME type and the web manifest. Avoid rewriting missing assets to the homepage.

## 3 · Follow-up checks

- Confirm the practice guidance with a pranayama teacher and clinician. Complete DEVICE_CHECK.md and the approved usability pilot. Keep all records anonymous. Clear artwork rights and confirm privacy contact details and hosting disclosures for the live site. Obtain separate Android release approval.
- On the chosen host check the home page, an exercise, /app/, /privacy/ and /safety/ under the chosen base. Check both phone orientations. Test a full minute, pause, session history, a different tab and a fresh offline app launch. Try keyboard navigation and large text. Site visitors must always be able to stop.
- Submit the deployed sitemap.xml in a verified Search Console property and Bing Webmaster Tools. Inspect the live canonical and rendered HTML for home and one guide. Test structured data with Schema.org Validator. On a project subpath only the origin’s /robots.txt controls crawlers. The project sitemap can be submitted directly. Search position, answer citations and rich results are never guaranteed.

### Search and profile updates

- Connect the founder's domain to the existing Sites project. Check the DNS records the host supplies, HTTPS certificate and the app route before making it canonical. Keep the old player accessible because browser history belongs to the origin where it was saved.
- Set SITE_URL for the new production build and change the default origin and regression check together. Confirm /robots.txt, /sitemap.xml, /llms.txt, /llms-full.txt, the app manifest, share links and every canonical URL on the final host. The plain text comes from the public HTML. The app and 18 static pages belong in the sitemap.
- To verify a URL-prefix property in Google Search Console, supply the public HTML tag's content value as GOOGLE_SITE_VERIFICATION at build time. Keep that value in future builds. A DNS-verified Domain property needs no HTML tag. Use URL Inspection and the Page indexing report to separate discovery from ranking.
- Enter the confirmed YouTube, Instagram and X URLs in site/discovery.mjs. Those addresses drive the footer, channel page and site identity metadata. The founder's personal Substack link stays separate from brand identity.

## 4 · Android is a separate release

The test APK installs as com.prana.breath.preview. Keep it for device validation. The release bundle uses com.prana.breath, code 10. Confirm application ID ownership and version code availability in the intended Play account. Confirm Play eligibility, any required testing track and fees before proceeding. No paid services have been authorised.

```sh
./gradlew --project-cache-dir .gradle/factory :app:bundleRelease :app:lintRelease --console=plain
```

The generated app-release.aab is unsigned. Use your own protected upload key and documented recovery process, then verify the signed bundle and test the Play-delivered build before production. Do not send credentials in chat or commit them to source. Complete store disclosures for privacy, health, data safety, content rating and support. Release only after the checks in RELEASE_REVIEW.md and explicit approval.
