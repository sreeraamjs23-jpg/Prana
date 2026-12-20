# Breathloom · launch guide

**Release status**
This is a private candidate. The website and the installable web app can ship together. The Android testing APK and unsigned app bundle must stay private. No publication, signing key generation, account creation, domain purchase or search submission has been performed.

## 1 · Choose the public address

The packaged website targets `https://sreeraamjs23-jpg.github.io/Prana/` based on the existing repository. This is a proposed GitHub Pages address. Confirm the repository is public, Pages is available for free and the address is yours. Check the name against app stores and trademark registers in your launch markets. Do not assume name availability.

On a different host, set SITE_URL to the final HTTPS base, including any subdirectory, before building. Never use the private preview as the canonical address. The same origin should serve the website and app. Moving to a new host will create a separate browser history.

## 2 · Prepare only the public files

The prebuilt website ZIP contains the contents of `build/site`. Use that folder alone as the static site root. Never upload the full source, the private downloads folder, a signing key, the test APK or the unsigned bundle as website files.

To rebuild from source, use Node 24 and Chromium as described in README.md. Use the full check for any source change. For a different domain, export SITE_URL before running either build. The following shell commands use the proposed default.

```sh
export SITE_URL=https://sreeraamjs23-jpg.github.io/Prana/
npm ci
npm run build:site
node --test tests/site.mjs
```

For GitHub Pages, put the extracted files, including .nojekyll, at the root of a dedicated publishing branch. In Settings → Pages, select Deploy from a branch and that branch’s root. Keep the source branch intact. If using an existing Pages site, back it up and check for a custom domain before replacing anything. Use HTTPS. A server must serve index.html for directory URLs, the correct JavaScript MIME type and the web manifest. Avoid rewriting missing assets to the homepage.

## 3 · Release gates

- Confirm the practice guidance with a pranayama teacher and clinician. Complete DEVICE_CHECK.md and the approved usability pilot. Keep all records anonymous. Clear artwork rights and confirm privacy contact details and hosting disclosures before public use. Obtain the founder’s release decision.
- On the chosen host check the home page, an exercise, /app/, /privacy/ and /safety/ under the chosen base. Check both phone orientations. Test a full minute, pause, session history, a different tab and a fresh offline app launch. Try keyboard navigation and large text. Site visitors must always be able to stop.
- Submit the deployed sitemap.xml in a verified Search Console property and Bing Webmaster Tools. Inspect the live canonical and rendered HTML for home and one guide. Test structured data with Schema.org Validator. On a project subpath only the origin’s /robots.txt controls crawlers. The project sitemap can be submitted directly. Search position, answer citations and rich results are never guaranteed.

## 4 · Android is a separate release

The test APK installs as com.prana.breath.preview. Keep it for device validation. The release bundle uses com.prana.breath, code 9. Confirm application ID ownership and version code availability in the intended Play account. Confirm Play eligibility, any required testing track and fees before proceeding. No paid services have been authorised.

```sh
./gradlew --project-cache-dir .gradle/factory :app:bundleRelease :app:lintRelease --console=plain
```

The generated app-release.aab is unsigned. Use your own protected upload key and documented recovery process, then verify the signed bundle and test the Play-delivered build before production. Do not send credentials in chat or commit them to source. Complete store disclosures for privacy, health, data safety, content rating and support. Release only after the checks in RELEASE_REVIEW.md and explicit approval.
