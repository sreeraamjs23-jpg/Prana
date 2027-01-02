import { profiles, channelLinks, timerAnswers, writeReadingCopies } from './discovery.mjs'
import { weave } from './weave.mjs'
import { cpSync, writeFileSync, readFileSync, mkdirSync, rmSync, existsSync } from 'node:fs'
import { resolve } from 'node:path'

import { chromium } from 'playwright-core'
import { practices, faq, references } from './content.mjs'

const base = new URL(process.env.SITE_URL || 'https://pranatma.com/')
if (
  base.protocol !== 'https:' ||
  base.search ||
  base.hash ||
  base.username ||
  base.password ||
  !/^\/[a-z0-9_/-]*$/i.test(base.pathname)
)
  throw Error('Set SITE_URL to a public HTTPS site root')
if (!base.pathname.endsWith('/')) base.pathname += '/'
const out = resolve('build/site')
rmSync(out, { recursive: true, force: true })
mkdirSync(out, { recursive: true })
const save = (f, s) => writeFileSync(out + '/' + f, s)
const read = (f) => readFileSync(f, 'utf8')
const link = (f) => new URL(f, base).href
cpSync('app/build/web/fonts', out + '/fonts', { recursive: true })
cpSync('app/build/web/factory.js', out + '/factory.js')
cpSync('site/media', out, { recursive: true })
for (const f of ['mark.svg', 'site.css', 'landing.js']) cpSync('site/' + f, out + '/' + f)
save('.nojekyll', '')
if (base.href === 'https://pranatma.com/') {
  const key = read('site/indexnow.txt').trim()
  if (!/^[a-f0-9]{32}$/.test(key)) throw Error('Invalid IndexNow verification file')
  save(key + '.txt', key)
}
const pages = []
const verification = process.env.GOOGLE_SITE_VERIFICATION || ''
if (verification && !/^[A-Za-z0-9_-]{10,180}$/.test(verification))
  throw Error('Invalid Google site verification value')
const paths = {
  arrow: 'M4 12h16m-7-7 7 7-7 7',
  up: 'M5 19 19 5M6 5h13v13',
  down: 'M12 3v17m-7-7 7 7 7-7',
  menu: 'M3 8h18M3 16h18',
  close: 'M5 5l14 14M5 19 19 5',
  play: 'M6 4Q6 2 8 3L21 11Q23 12 21 13L8 21Q6 22 6 20Z',
}
const icon = (id) =>
  `<svg aria-hidden="true" viewBox="0 0 24 24" fill="${id === 'play' ? 'currentColor' : 'none'}" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round"><path d="${paths[id]}"/></svg>`
const lotus = read('site/mark.svg').replace('<svg ', '<svg aria-hidden="true" ')
const logo = (prefix) => `<a class="logo" href="${prefix}">${lotus}Prāṇātma</a>`
const header = (p) =>
  `<a class="skip" href="#main">Skip to content</a><header class="wrap">${logo(p)}<nav id="links" aria-label="Main"><a href="${p}#exercises">Exercises</a><a href="${p}breathing-timer/">Breathing timer</a><a href="${p}pranayama/">Pranayama</a><a href="${p}#faq">FAQ</a></nav><a class="open" href="${p}app/">Android app</a><button id="menu" aria-label="Navigation menu" aria-expanded="false" aria-controls="links">${icon('menu')}${icon('close')}</button></header>`
const brandProfiles = [profiles.YouTube, profiles.Instagram, profiles.X]
const email = 'kognitivlabs@gmail.com'
const contact = `<a href="mailto:${email}">${email}</a>`
function footer(p, url, title) {
  const encoded = encodeURIComponent(url)
  const invitation = encodeURIComponent(title)
  const shares = [
    ['X', 'https://twitter.com/intent/tweet?text=' + invitation + '&amp;url=' + encoded],
    ['WhatsApp', 'https://wa.me/?text=' + invitation + '%20' + encoded],
    ['Facebook', 'https://www.facebook.com/sharer/sharer.php?u=' + encoded],
    ['LinkedIn', 'https://www.linkedin.com/sharing/share-offsite/?url=' + encoded],
    ['Telegram', 'https://t.me/share/url?url=' + encoded + '&amp;text=' + invitation],
    ['Bluesky', 'https://bsky.app/intent/compose?text=' + invitation + '%20' + encoded],
    ['Reddit', 'https://www.reddit.com/submit?url=' + encoded + '&amp;title=' + invitation],
  ]
  return `<footer><div class="wrap">${logo(p)}<nav aria-label="Information"><a href="${p}answers/">Help</a><a href="${p}channels/">Video</a><a href="${p}about/">About &amp; sources</a><a href="${p}app/">Android app</a><a href="${p}safety/">Safety</a><a href="${p}privacy/">Privacy</a><a href="${p}terms/">Terms</a><a href="mailto:${email}">Contact</a></nav></div>
  <div class="wrap bottom"><nav aria-label="Channels">${channelLinks()}</nav>
  <button id="shareSite" aria-haspopup="dialog"><svg aria-hidden="true" viewBox="0 0 24 24" stroke="currentColor" stroke-width="1.7" fill="none"><circle cx="5" cy="12" r="3"/><circle cx="18" cy="5" r="3"/><circle cx="18" cy="19" r="3"/><path d="m8 11 7-4M8 13l7 4"/></svg>Share Prāṇātma</button></div>
  </footer>
  <dialog id="shareDialog" aria-labelledby="shareTitle"><button class="exit" aria-label="Close sharing">${icon('close')}</button>
  <h2 id="shareTitle">Share this page</h2><p>Only this page’s public link is shared. Your practice stays private.</p>
  <div class="shareButtons"><button id="copySite" class="button">Copy link</button><button class="open" hidden id="nativeShare">More apps</button></div>
  <input type="text" readonly hidden aria-label="Website address" id="publicAddress" value="${url}"><span role="status" id="copied"></span>
  <div class="social">${shares.map(([label, href]) => `<a target="_blank" rel="noopener noreferrer" href="${href}">${label}</a>`).join('')}</div>
  <a class="filmDownload" href="${p}pranatma.mp4" download="Prāṇātma.mp4">Save video for Instagram or YouTube Shorts</a>
  </dialog>`
}
const spotlight = `<section class="wrap tips" aria-labelledby="tipTitle">
<button id="watch" aria-label="Watch Two gentle breaths, 25 seconds" aria-haspopup="dialog">
<img src="./film-cover.jpg" width="540" height="960" loading="lazy" alt="Two gentle breaths, a 25-second guided practice"><span>${icon('play')}</span><small>Watch · 0:25</small></button>
<div><h2 id="tipTitle">A few ways to begin</h2>
<details data-tip="pace"><summary>What if the count is too long?</summary><p>Tap <strong>Own pace</strong> in the one-minute player. The timer keeps going while you breathe naturally. Stop if you feel uncomfortable.</p></details>
<details data-tip="quiet"><summary>Can I practise with my eyes closed?</summary><p>Sit somewhere safe. Notice the air at your nose, then let the next breath come on its own. You can ignore the count.</p></details>
<details data-tip="time"><summary>Only have a minute?</summary><p>Tap <a href="#start">Start breathing</a> at the top of this page. Choose Own pace whenever you want to drop the count.</p></details>
</div></section>
<dialog id="filmDialog" aria-label="Two gentle breaths"><button class="exit" aria-label="Close video">${icon('close')}</button><video id="launchFilm" controls playsinline preload="none" width="540" height="960" src="./pranatma.mp4" aria-label="Two gentle breaths with music and on-screen instructions"><track kind="captions" srclang="en" label="English" src="./captions.vtt"></video><a href="./pranatma.mp4" download="Prāṇātma.mp4">Save video</a></dialog>`
const kicker = (t) => `<div class="kicker">${t}</div>`
const playLink = '<a class="button" href="../app/">Android app · December 2026 target</a>'
const escape = (s) => s.replaceAll('&', '&amp;').replaceAll('"', '&quot;').replaceAll('<', '&lt;')
const urls = []
// Same-origin files only. The launch list is the single outside connection.
const policy =
  "default-src 'none'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; font-src 'self'; media-src 'self'; connect-src https://launch.pranatma.com; form-action https://launch.pranatma.com; base-uri 'none'"
function page(slug, title, description, body, extras = []) {
  const p = slug ? '../' : './',
    url = link(slug ? slug + '/' : '')
  urls.push(url)
  pages.push({ url, title, description, body })
  const data = {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'Organization',
        '@id': link('#publisher'),
        name: 'Prāṇātma',
        email,
        logo: link('icon-192.png'),
        url: base.href,
        sameAs: brandProfiles,
      },
      {
        '@type': 'WebSite',
        publisher: { '@id': link('#publisher') },
        '@id': link('#website'),
        name: 'Prāṇātma',
        url: base.href,
        sameAs: brandProfiles,
        inLanguage: 'en',
      },
      {
        '@type': 'WebPage',
        '@id': url + '#page',
        url,
        name: title,
        description,
        inLanguage: 'en',
        isPartOf: { '@id': link('#website') },
        isAccessibleForFree: true,
      },
      ...(slug
        ? [
            {
              '@type': 'BreadcrumbList',
              itemListElement: [
                { '@type': 'ListItem', position: 1, item: base.href, name: 'Prāṇātma' },
                { '@type': 'ListItem', position: 2, name: title, item: url },
              ],
            },
          ]
        : []),
      ...extras,
    ],
  }
  if (slug) mkdirSync(out + '/' + slug, { recursive: true })
  save(
    (slug ? slug + '/' : '') + 'index.html',
    `<!doctype html><html lang="en"><head>
<meta charset="utf-8"><meta http-equiv="Content-Security-Policy" content="${policy}"><meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>${escape(title)}</title><meta name="description" content="${escape(description)}">
${!slug && verification ? `<meta name="google-site-verification" content="${verification}">` : ''}
<link rel="alternate" type="text/plain" title="All written guides" href="${p}llms-full.txt">
<meta name="robots" content="index,follow,max-image-preview:large">
<link rel="canonical" href="${url}"><meta name="theme-color" content="#08121e">
<meta property="og:type" content="website"><meta property="og:title" content="${escape(title)}"><meta property="og:site_name" content="Prāṇātma"><meta property="og:description" content="${escape(description)}"><meta property="og:url" content="${url}">
<meta property="og:image" content="${link('share.jpg')}"><meta property="og:image:alt" content="Prāṇātma’s golden breathing guide above a mountain lake"><meta name="twitter:card" content="summary_large_image">
<link rel="icon" sizes="16x16 32x32 48x48 64x64" href="${p}favicon.ico">
<link rel="icon" type="image/png" sizes="192x192" href="${p}icon-192.png">
<link rel="icon" type="image/svg+xml" sizes="any" href="${p}mark.svg"><link rel="apple-touch-icon" href="${p}icon-192.png">
<link rel="preload" href="${p}fonts/lora-latin-wght-normal.woff2" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="${p}site.css">
<script type="application/ld+json">${JSON.stringify(data).replaceAll('<', '\\u003c')}</script>
${body.includes('id="player"') || body.includes('id="companions"') ? `<script defer src="${p}factory.js"></script>` : ''}<script defer src="${p}landing.js"></script></head>
<body class="${slug ? 'inner' : 'home'}">${header(p)}<main id="main">${body}</main>${footer(p, url, title)}</body></html>`,
  )
}
const questions = (items) =>
  items.map(([q, a]) => `<details><summary>${q}</summary><p>${a}</p></details>`).join('')
const qa = (items) => ({
  '@type': 'FAQPage',
  mainEntity: items.map(([name, text]) => ({
    '@type': 'Question',
    name,
    acceptedAnswer: { '@type': 'Answer', text },
  })),
})
// The rhythm marks are sketches, not measurements.
const cues = {
  'sama-vritti': [
    '4 seconds in, 4 seconds out',
    'M2 30C15 30 15 6 28 6S41 30 54 30 67 6 80 6 93 30 106 30',
  ],
  'long-exhale': [
    '3 seconds in, 4 seconds out',
    'M2 30C10 30 10 6 20 6S37 30 54 30C62 30 62 6 72 6S89 30 106 30',
  ],
  'lights-low': [
    'Rest without counting',
    'M2 24Q16 16 29 24T55 24T81 24T106 24M44 4a13 13 0 0 0 23 8A16 16 0 0 1 44 4Z',
  ],
  'anulom-vilom': [
    'Switch sides after each inhale',
    'M2 18Q15 -6 28 18T54 18T80 18T106 18M2 18Q15 42 28 18T54 18T80 18T106 18',
  ],
  bhramari: [
    'Hum softly as you breathe out',
    'M2 18h8l4 -7 5 14 6 -21 7 28 7 -25 6 22 5 -18 6 15 5 -12 5 9 6 -8 5 6 6 -5 5 3 5 -1h13',
  ],
  resonance: ['5½ seconds each way', 'M2 30C28 30 28 6 54 6S80 30 106 30'],
  'three-oclock': [
    'Follow the start of each inhale',
    'M2 29C9 29 13 7 19 7S29 29 36 29 47 7 54 7 64 29 71 29 81 7 88 7 99 29 106 29',
  ],
  'quiet-noise': ['Listen for a steady sound', 'M2 24Q13 0 24 16T46 20T68 19T90 18L106 18'],
}
const rhythmById = {
  'sama-vritti': '4-4',
  'long-exhale': '3-4',
  'lights-low': 'natural',
  'anulom-vilom': 'sides',
  bhramari: 'hum',
  resonance: 'resonance',
  'three-oclock': '4-4',
  'quiet-noise': 'natural',
}
const directory = practices
  .map(([slug, title, , category, n, id]) => {
    const [cue, path] = cues[id]
    return `<a class="practice" data-category="${id === 'quiet-noise' ? 'Stress' : category}" href="./${slug}/">
 <svg class="rhythm" aria-hidden="true" viewBox="0 0 108 36" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="${path}"/></svg>
 <strong>${title}</strong><span class="cue">${cue}</span><span class="duration">${n} min</span>${icon('arrow')}</a>`
  })
  .join('')
const companions = (prefix) => `<section id="companions" class="wrap" hidden>
 <div class="companion-art"><img id="largePortrait" width="360" height="360" alt="Your chosen breathing companion"><div id="people" role="group" aria-label="Choose a companion"></div></div>
 <div class="sample">${kicker('21-day journey preview')}
 <h2 id="personName">Meet your companion</h2>
 <p id="personLine"></p>
 <div class="day-controls"><button aria-label="Previous day" id="prevDay">${icon('arrow')}</button><span id="dayLabel"></span><button aria-label="Next day" id="nextDay">${icon('arrow')}</button></div>
 <input type="range" min="1" max="21" id="day" value="1" aria-label="Preview day">
 <div aria-live="polite"><h3 id="dayTitle"></h3><p id="dayPrompt"></p></div>
 <a class="more" href="${prefix}breathing-timer/" id="sampleLink">Try a minute of this rhythm ${icon('arrow')}</a>
 </div></section>`
const player = `<dialog id="player" aria-labelledby="sessionTitle"><div class="session">
<button class="exit" aria-label="End practice" id="end">${icon('close')}</button>
<div id="sessionTitle">One minute of equal breathing</div>
<div class="guide"><canvas id="bloom" aria-hidden="true"></canvas><div><strong id="phase" aria-live="polite"></strong><span id="count"></span></div></div>
<div id="controls"><p id="playerHint">Keep it gentle. Stop if you feel dizzy or uncomfortable.</p><div><button class="button" id="pause">Pause</button><button id="natural" class="open">Own pace</button></div><small id="left"></small></div>
<div id="result" hidden><p>Let the next breath come on its own.</p><button id="done" class="button">Done</button></div></div></dialog>`
page(
  '',
  'Free Breathing Exercises & Pranayama Timer | Prāṇātma',
  'Start a free one-minute breathing timer or choose from eight breathing exercises for stress, sleep and focus. Follow step-by-step pranayama guides without signing up.',
  `
<section class="hero"><div class="wrap split">
<div class="intro">${kicker('Free breathing exercises')}<h1>One minute.<br>Ten breaths.</h1>
<p>As the petals open, breathe in for three seconds. Breathe out as they fold back in.</p>
<div class="actions"><button id="start" class="button">${icon('play')}Start breathing</button><a href="./breathing-timer/">Change rhythm ${icon('arrow')}</a></div>
<div class="benefits">Go at your own pace. No sign-up required.</div></div>
<div class="instrument"><button id="orb" aria-label="Start one minute of guided breathing"><picture><source media="(max-width: 750px)" srcset="./small.webp"><img class="threads" src="./loom.webp" width="1080" height="1080" alt="Fine gold threads form a ring around the breathing guide" fetchpriority="high"></picture>
<canvas id="living" aria-hidden="true"></canvas>
<img src="./mark.svg" alt="Lotus at the centre of the guide"></button>
<button id="motion" hidden>Pause animation</button></div></div></section>
<noscript><p class="wrap">Enable JavaScript for the breathing timer. All written guides are available below.</p></noscript>
<section id="exercises" class="section"><div class="wrap"><div class="row"><h2>Choose your practice</h2><div class="filters" aria-label="Filter exercises" role="group">${['All', 'Unwind', 'Focus', 'Sleep', 'Stress'].map((t) => `<button data-filter="${t}" aria-pressed="${t === 'All'}">${t}</button>`).join('')}</div></div>
<div id="cards">${directory}</div><button class="more" id="moreGuides" aria-controls="cards" hidden>View all 8 guides</button>
<p class="timer-link">Another pace? <a href="./breathing-timer/">Set the breathing timer</a>.</p></div></section>
${companions('./')}
<section class="wrap invitation">
<div><h2>From one minute to 21 days</h2><p>Try a daily lesson, look back at your practice history and pick up where you left off. Your practice stays private to you.</p><a href="./21-day-journey/">How My Path works</a> · <a href="./privacy/">Privacy</a></div>
<a class="button" href="./app/">Preview the Android app ${icon('arrow')}</a></section>
<section class="wrap section faq" id="faq"><h2>Common questions</h2>${questions(faq)}<p>Practise seated somewhere safe. Never while driving or in water. <a href="./safety/">Read the safety guide</a>.</p></section>${spotlight}${player}`,
  [
    qa(faq),
    {
      '@type': 'ItemList',
      name: 'Breathing exercises',
      itemListElement: practices.map(([slug, name], i) => ({
        '@type': 'ListItem',
        position: i + 1,
        name,
        url: link(slug + '/'),
      })),
    },
  ],
)
const sources = (ids) =>
  '<ul>' +
  ids.map((i) => `<li><a href="${references[i][1]}">${references[i][0]}</a></li>`).join('') +
  '</ul>'
const article = (tag, title, html) =>
  `<article class="wrap">${kicker(tag)}<h1>${title}</h1>${html}<a class="more" href="../#exercises">${icon('arrow')} Browse all exercises</a></article>`
const caution =
  '<p class="caution">Practise somewhere safe. Stop if dizzy, breathless or uncomfortable. <a href="../safety/">Practice precautions</a></p>'
for (const [
  i,
  [slug, name, sub, type, n, id, q, answer, steps, question, response],
] of practices.entries()) {
  const rhythm = rhythmById[id]
  const timerUrl = `../breathing-timer/#rhythm=${rhythm}&amp;minutes=${n}&amp;practice=${slug}`
  const related =
    practices.find((other) => other[0] !== slug && other[3] === type) ??
    practices.find(([key]) => key === 'long-exhale')
  const technique = {
    'sama-vritti': 'Sama Vṛtti',
    'anulom-vilom': 'Anulom Vilom',
    bhramari: 'Bhramari',
  }[id]
  page(
    slug,
    technique
      ? `${name} (${technique}) | Prāṇātma`
      : `${name} · ${n}-minute guided exercise | Prāṇātma`,
    answer.length <= 165 ? answer : answer.split('. ')[0] + '.',
    article(
      type + ' · ' + n + ' min',
      name,
      `<p class="lead">${sub}</p><p>${answer}</p>${['sides', 'hum'].includes(rhythm) ? `<p class="caution">${rhythm === 'sides' ? 'Skip if either nostril is blocked. Read the hand positions below before starting.' : 'Skip if you have a nose or ear infection. Stop humming before you run out of air.'} <a href="#instructions">See instructions</a></p>` : ''}
 <div class="practice-actions"><button class="button" id="start" data-rhythm="${rhythm}" data-minutes="${n}" data-practice="${slug}">${icon('play')}Start practice · ${n} min</button><a href="${timerUrl}">Adjust timer ${icon('arrow')}</a></div>${player}
 <h2 id="instructions">${q}</h2><ol>${steps.map((step, index) => `<li id="step-${index + 1}">${step}</li>`).join('')}</ol>${caution}
 <h2>${question}</h2><p>${response}</p>
 <h2>Background reading</h2><p>${['sides', 'hum'].includes(rhythm) ? 'The Common Yoga Protocol illustrates this technique. We omit holds and use optional counts.' : 'Prāṇātma suggests the timing above. The resources below cover comfortable breathing and general precautions.'}</p>${sources([3, 4].includes(i) ? [1, 2] : [0, 2])}<p>Page updated 20 December 2026 · <a href="../about/">About Prāṇātma</a></p><p>Related practice · <a href="../${related[0]}/">${related[1]}</a></p>`,
    ),
    [
      {
        '@type': 'HowTo',
        name,
        description: answer,
        totalTime: 'PT' + n + 'M',
        url: link(slug + '/'),
        step: steps.map((text, i) => ({
          '@type': 'HowToStep',
          position: i + 1,
          text,
          url: link(slug + '/#step-' + (i + 1)),
        })),
      },
    ],
  )
}
const info = (slug, title, heading, description, body, extras) =>
  page(
    slug,
    title + ' | Prāṇātma',
    description,
    article('Prāṇātma', heading, '<p class="lead">' + description + '</p>' + body),
    extras,
  )
info(
  'pranayama',
  'Pranayama for beginners',
  'What is pranayama?',
  'Pranayama is the practice of working with the breath in yoga. Beginners can start by noticing the breath, then gently matching the length of each inhale and exhale.',
  `<h2>Where to begin</h2><p>Start with <a href="../equal-breathing/">Sama Vṛtti</a> for an even rhythm. Try <a href="../alternate-nostril-breathing/">Anulom Vilom</a> to alternate nostrils or <a href="../humming-bee-breath/">Bhrāmarī</a> for a gentle hum.</p><h2>Why are there no holds?</h2><p>Some traditions include breath retention. These introductory practices keep the breath moving and leave advanced techniques to qualified instruction.</p>${caution}<h2>Origins</h2><p>Patañjali’s Yoga Sūtras II.49–50 discuss breathing after posture, including duration and count. Our timings are modern suggestions. The Common Yoga Protocol describes alternate nostril and humming practices on pages 35–38.</p>${sources([1, 4])}`,
)
info(
  '21-day-journey',
  'Free 21-day breathing journey',
  'A daily breathing practice',
  'Choose one of six illustrated characters and follow a free 21-day breathing journey. Start with three breaths and adapt the pace as you go.',
  `
 ${companions('../')}${playLink}<h2>What makes the journey personal?</h2><p>Choose an intention and the time you have. Your answers suggest a portrait and a starting practice. You can browse all six characters and change your choice. They are creative prompts, never a health assessment.</p>
 <h2>How the 21 days work</h2><ol><li>Try three gentle breaths or begin a daily lesson. Choose your own pace if counting feels uncomfortable.</li><li>Return to My Path for the next lesson. You can shorten a lesson to one minute.</li><li>See your progress in History. Only the first trial or a daily lesson advances the journey, once per local day. Missed days cost nothing.</li></ol>${caution}`,
)
info(
  'about',
  'About, evidence and sources',
  'Why Prāṇātma exists',
  'Prāṇātma is an independent, free breathing studio for adults. It pairs gentle practices rooted in Indian yoga with a visual timer you can adjust.',
  `
<h2>Where to find Prāṇātma</h2><p>We share Prāṇātma videos and updates as <a href="../channels/">@layarabreath</a> on Instagram, YouTube and X.</p><h2>Our approach</h2><p>Follow the opening petals as you breathe in and the closing petals as you breathe out. We keep all exercises open to everyone. There are no ads, accounts or paid plans.</p>
<p>Our <a href="../pranayama/">pranayama guide</a> explains the traditional influences. The optional reflection after a session takes inspiration from introspection in Vethathiri Maharishi’s SKY Yoga. We teach no initiation or advanced practices. No endorsement is implied.</p>
<h2>What does research say?</h2><p>A 2023 review by Fincham and colleagues pooled 12 randomised studies of self-reported stress in 785 adults. The average improvement was small to moderate. The studies varied and the authors identified risks of bias. These findings do not establish a benefit from this app or any individual rhythm.</p>
<h2>Contact</h2><p>For feedback, accessibility requests or corrections, email ${contact}. Please keep personal health information out of your message.</p><h2>References</h2>${sources([0, 1, 2, 3, 4, 5])}${caution}`,
)
info(
  'safety',
  'Breathwork safety',
  'Practise with care',
  'Sit somewhere safe and let your breathing stay easy. Never practise while driving, operating machinery or in water.',
  `
<h2>When should I stop?</h2><p>Stop if you feel dizzy, breathless, anxious or uncomfortable. Let your breathing return to normal. Seek medical help for severe or persistent symptoms.</p>
<h2>Before following counts</h2><p>Ask a clinician first if you are pregnant, recovering from surgery or managing a health condition. Never force a long breath, a hold or a rapid pace. A guide cannot measure your comfort or diagnose a condition.</p>
<p>Skip alternate nostril breathing if your nose is blocked. Skip humming with an ear or nose infection. You can always choose an uncounted practice or skip a session entirely.</p>${sources([0, 2])}`,
)
info(
  'privacy',
  'Privacy policy',
  'Privacy policy',
  'Prāṇātma keeps your Android practice on your device. The website timer runs in your browser without saving your sessions.',
  `<p>Effective 2 January 2027 · Android app and pranatma.com</p>
  <h2>What stays on your phone?</h2>
  <p>Prāṇātma works offline without an account. Your character, practice preferences, custom rhythms, sound, vibration and visual settings help the app remember your choices. The two quick questions and optional breath matching help suggest a starting practice. Individual answers and breath timings are discarded after discovery. If you match your breath, the app keeps two rounded starting counts.</p>
  <p>History stores the practice, source, date, duration, breath count, rhythm and any feelings or reflections you enter. Ending a practice early keeps its minutes, from one minute up. Completed lessons and practice dates determine your 21-day progress, weekly guidance, palettes, shields and Constellation Cup. Records have no automatic expiry. Anyone who can unlock your phone may see them.</p>
  <h2>Permissions and device access</h2>
  <p>The Android app has no internet permission. It does not send us your practice or health information, access Health Connect, or request your camera, microphone, contacts or location. It uses no advertising ID, ads or analytics SDK. We do not sell personal data.</p>
  <p>Vibration provides tactile cues. Optional notifications use schedules stored on your phone. Android can restore reminders after a restart. You can turn them off in Settings. A reminder may appear on your lock screen. The home screen widget shows your character, path day, cycle, active days and today’s practice title. Neither displays your reflections or feelings.</p>
  <h2>Buying the extra paths</h2>
  <p>Google Play handles the one optional payment and the receipt under its own terms. The app keeps only whether you have looked at the paths and whether your Google account owns them. After you first open them, it asks the Play Store app on your phone again at each visit, so a slow payment is not missed. We never see your card. Google gives us an order record, as it does for every app.</p>
  <h2>Phone backup and locked copies</h2>
  <p>On Android 9 and later, Android’s own backup can carry one copy of your progress, settings, sessions, feelings and reflections in the private backup of your Google account. The app allows this only when your phone can encrypt the backup with your screen lock. Google provides the service under its own terms and we cannot see the copy. It returns when you install the app on a phone using the same account. Turn it off in Settings → Keep my progress. The next backup is then empty.</p>
  <p>You can also save a copy locked with your own password to a place you pick. We never receive the file or the password, and cannot recover either.</p>
  <h2>When you share or save</h2>
  <p>A Breathe together invite holds a practice, a length and a start time. It has no name or practice history, and goes only through the app you choose.</p>
  <p>The app creates cards locally. A session card shows its length, technique and counts. Week and journey cards show total time, sessions, days and shields. Award cards show your shield or trophy and progress. Cards can show your character. They exclude your notes, feelings, quiz answers, dates and clock times. Export my history saves a file with all your sessions, feelings and reflections to the place you pick. When you choose to share, the receiving app may get the image, invitation text and public link. Downloads, clipboard copies and messages can remain outside the app after a reset.</p>
  <h2>How do I delete my data?</h2>
  <p>Open Settings → Reset local data → Erase local data. This clears history, reflections, progress, preferences and legacy hold records and disables reminders on that installation. The next phone backup is then empty. Locked copies and exports you saved elsewhere stay until you delete them. We cannot retrieve or restore any of these records. Remove widgets from your home screen separately.</p>
  <h2>Website and external links</h2>
  <p>The web timer does not send us breathing counts. Clear site data in your browser to remove cached files and any records from earlier web versions. Opening this page from Android uses your browser. Our hosting providers, OpenAI Sites and Cloudflare, may process IP addresses, requested pages and browser details for delivery and security. Cloudflare may set a short-lived security cookie.</p>
  <p>Website sharing offers the public link and page text without practice records. Google Play, social networks and other external services handle activity under their own policies.</p>
  <h2>Optional Android launch email</h2>
  <p>If you join the website waitlist, we store your email address and signup time in Cloudflare D1 solely to announce the Android launch. Cloudflare limits repeated requests by IP address. The list is separate from practice data. We delete it within 30 days of the announcement or cancellation. Clearing the app does not unsubscribe you.</p>
  <h2>Privacy requests</h2>
  <p>For questions or deletion requests, email ${contact}. To leave the list, write from the address you registered. We use the details you send to respond and handle your request. Please leave private reflections and medical details out of your message.</p>`,
)
info(
  'terms',
  'Terms of use',
  'Terms of use',
  'Effective 20 December 2026',
  `<p>Prāṇātma is a breathing guide for adults. The website and your first 21-day path are free. Extra paths in the Android app need one optional payment through Google Play, whose refund rules apply. By using the website, you agree to these terms.</p>
 <h2>Practise with care</h2><p>Our exercises are for general education and wellbeing. They cannot diagnose or treat a condition. Avoid driving, water and machinery during practice. Stop if you feel unwell. Read <a href="../safety/">the safety guide</a> before you begin.</p>
 <h2>Fair use</h2><p>Use the exercises for personal practice and share links freely. Please respect the rights of the creators of the text, artwork and recordings. Do not disrupt the service, misuse the form or sign up anyone else.</p>
 <h2>Availability</h2><p>Features may change and service can be interrupted. The Android release window is an estimate. We will post changes to these terms here with an updated effective date.</p>
 <p>Read the <a href="../privacy/">privacy policy</a> or contact ${contact}.</p>`,
)
const screens = [
  ['today', 'My Path', 'Day two of the Agni journey with a five-minute lesson'],
  ['play', 'Bloom', 'Live Bloom breathing guidance showing an inhale and a countdown'],
  ['map', '21 days', 'Three chapters of the 21-day practice plan'],
  ['history', 'History', 'Sample breathing history showing session lengths and reflections'],
]
page(
  'app',
  'Prāṇātma for Android | December 2026 launch target',
  'See Prāṇātma for Android, planned for December 2026. Explore six companions and a 21-day practice. Sign up for one email when the free app is on Google Play.',
  `<section class="wrap release">
 <div class="pitch">${kicker('Google Play · December 2026 target')}<h1>Prāṇātma for Android</h1>
 <p>Follow a companion through 21 daily lessons. Practise offline and keep your history on your phone.</p>
 <form id="notify" method="post" action="https://launch.pranatma.com/notify" hidden>
 <label for="address">Email me when the app is ready</label>
 <div class="join"><input type="email" name="email" autocomplete="email" id="address" required maxlength="254" placeholder="you@example.com"><button class="button">Notify me</button></div>
 <small>One launch email. No newsletter. <a href="../privacy/">Privacy policy</a></small>
 <p id="notice" role="status"></p></form>
 <noscript>Follow our <a href="../channels/">launch updates</a>.</noscript>
 <a class="more" href="#companions">Meet all six companions ${icon('down')}</a></div>
 <figure class="device"><div>${screens.map(([file, , alt], i) => `<img width="585" height="1266" src="../screens/${file}.webp" alt="${alt}" ${i ? 'hidden' : ''}>`).join('')}</div>
 <figcaption><div role="group" aria-label="Preview app screens">${screens.map(([, title], i) => `<button data-screen="${i}" aria-pressed="${!i}">${title}</button>`).join('')}</div>App preview with sample data</figcaption></figure></section>
 ${companions('../')}
 <section class="wrap invitation"><div><h2>Watch two gentle breaths</h2><p>Try the free timer while you wait for the Android release.</p><a href="../channels/">Watch the 25-second film</a></div><a class="button" href="../breathing-timer/">Try the timer</a></section>`,
)
mkdirSync(out + '/install')
save(
  'install/index.html',
  `<!doctype html><html lang="en"><head><meta charset="utf-8"><title>Prāṇātma for Android</title><link rel="canonical" href="${link('app/')}"><meta http-equiv="refresh" content="0;url=../app/"></head><body><a href="../app/">Android app · December 2026 target</a></body></html>`,
)
cpSync('site/service.js', out + '/app/sw.js')
page(
  'answers',
  'Prāṇātma guide | Timer, 21-day path and practice history',
  timerAnswers[0][1],
  article(
    'Quick answers',
    'How to use Prāṇātma',
    timerAnswers.map(([q, a]) => `<h2>${q}</h2><p>${a}</p>`).join('') +
      `<h2>Choose a starting point</h2><p>Try the <a href="../breathing-timer/">one-minute timer</a>, read about the <a href="../21-day-journey/">21-day journey</a> or read the <a href="../pranayama/">beginner’s guide to pranayama</a>.</p>
    <p><a href="../llms-full.txt">Read all guides in plain text</a> · <a href="../privacy/">Privacy</a> · <a href="../safety/">Safety</a></p>`,
  ),
  [qa(timerAnswers)],
)
const seconds = (initial) =>
  Array.from({ length: 9 }, (_, i) => 2 + i / 2)
    .map(
      (value) =>
        `<option value="${value}" ${value === initial ? 'selected' : ''}>${value} sec</option>`,
    )
    .join('')
info(
  'breathing-timer',
  'Free custom breathing timer with visual cues',
  'Breathing timer',
  'Choose a rhythm or set your own. No sign-up or download needed.',
  `<div class="timer">
  <label>Rhythm<select id="rhythm"><option value="3-3">3 seconds in, 3 seconds out</option><option value="3-4">3 seconds in, 4 seconds out</option><option value="4-4">4 seconds in, 4 seconds out</option>
  <option value="custom">Custom rhythm</option><option value="sides">Alternate nostrils</option><option value="hum">Humming bee</option><option value="resonance">Resonance</option><option value="natural">My own pace</option></select></label>
  <label>Duration<select id="minutes"><option value="1">1 minute</option><option value="2">2 minutes</option><option value="4">4 minutes</option></select></label>
  <div id="custom" hidden><label>Inhale<select id="inhale">${seconds(3)}</select></label><label>Exhale<select id="exhale">${seconds(4)}</select></label></div>
  <p id="cueHelp" aria-live="polite"></p>
  <button class="button" id="start">${icon('play')}Start one minute</button></div>
  <script type="application/json" id="presets">${JSON.stringify(practices.map(([slug, title, , , minutes, id]) => ({ slug, title, minutes, rhythm: rhythmById[id] })))}</script>
  <noscript><p>Enable JavaScript for the timer or follow the <a href="../equal-breathing/">equal breathing instructions</a>.</p></noscript>
  ${caution}${player}
  <h2>How many breaths fit in a minute?</h2>
  <p>One inhale and one exhale make a cycle. At three seconds each way you get ten full cycles in a minute. With three seconds in and four out, you get eight cycles and four seconds to rest. Four seconds each way gives you seven cycles and four seconds to rest.</p>
  <h2>How do I set a custom rhythm in the upcoming Android app?</h2>
  <ol><li>Open My Rhythm. Tap the exercise name to choose a technique, or select Adjust rhythm to change the timing.</li>
  <li>Set the inhale and exhale in seconds. Choose the session target and check the estimated length.</li>
  <li>Tap Use this rhythm, then begin when you are ready. If counts are off, you can keep breathing naturally.</li></ol>
  ${playLink}
  <h2>Can I follow sound instead?</h2><p>The web timer is silent. In the upcoming Android app, open Settings and choose Sound. Preview a cue at low volume. If you prefer silence, follow Bloom or Wave on screen.</p>
  <p>See <a href="../answers/">how to find a completed session</a> or <a href="../app/">preview the Android app</a>.</p>`,
  [
    {
      '@type': 'WebApplication',
      name: 'Prāṇātma breathing timer',
      applicationCategory: 'HealthApplication',
      operatingSystem: 'Any',
      browserRequirements: 'JavaScript and HTML dialog support',
      url: link('breathing-timer/'),
      isAccessibleForFree: true,
      description:
        'An adjustable visual breathing timer with one, two and four minute sessions. No download or account is required.',
    },
  ],
)
const transcript = read('site/media/captions.vtt')
  .split(/\r?\n/)
  .filter((line) => line && line !== 'WEBVTT' && !/^\d/.test(line))
  .join(' ')
info(
  'channels',
  'Two gentle breaths · 25-second guided breathing video',
  'Two gentle breaths',
  'Take 25 seconds to follow the light. Breathe at your own pace and stop if you feel uncomfortable.',
  `<video class="short-film" controls playsinline preload="none" poster="../film-cover.jpg" src="../pranatma.mp4"><track kind="captions" srclang="en" label="English" src="../captions.vtt"></video>
  <details><summary>Read the video transcript</summary><p>${escape(transcript)}</p></details>
  <h2>Follow @layarabreath</h2><p><a href="${profiles.Instagram}">Instagram</a> · <a href="${profiles.YouTube}">YouTube</a> · <a href="${profiles.X}">X</a></p>
  <h2>Writing</h2><p>Follow <a href="${profiles.Substack}">@sreeraamjs on Substack</a>.</p>`,
  [
    {
      '@type': 'VideoObject',
      name: 'Two gentle breaths',
      description: 'Follow the light through two gentle breaths at your own pace.',
      mainEntityOfPage: link('channels/'),
      contentUrl: link('pranatma.mp4'),
      thumbnailUrl: link('film-cover.jpg'),
      duration: 'PT25S',
      uploadDate: '2026-12-20',
      transcript,
      inLanguage: 'en',
      isAccessibleForFree: true,
    },
  ],
)

save('robots.txt', 'User-agent: *\nAllow: /\nSitemap: ' + link('sitemap.xml') + '\n')
save(
  'sitemap.xml',
  '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">' +
    urls.map((url) => '<url><loc>' + url + '</loc></url>').join('\n') +
    '</urlset>',
)
save(
  '404.html',
  `<!doctype html><html lang="en"><meta charset="utf-8"><meta name="robots" content="noindex"><title>Page not found | Prāṇātma</title><h1>We couldn’t find that page.</h1><a href="${base.pathname}">Return to Prāṇātma</a></html>`,
)
// Produce share and bookmark images from the same local artwork as the shipped site.
const browser = await chromium.launch({
  executablePath:
    process.env.CHROMIUM_PATH ||
    (existsSync('/usr/bin/chromium') ? '/usr/bin/chromium' : undefined),
})
try {
  const tab = await browser.newPage({
    viewport: { width: 1200, height: 630 },
    reducedMotion: 'reduce',
  })
  await writeReadingCopies(tab, pages, save, link)
  const [large, small] = await tab.evaluate(weave)
  save('loom.webp', Buffer.from(large, 'base64'))
  save('small.webp', Buffer.from(small, 'base64'))
  const landscape = await tab.evaluate(async (data) => {
    const img = new Image()
    img.src = 'data:image/webp;base64,' + data
    await img.decode()
    const canvas = document.createElement('canvas')
    canvas.width = 1600
    canvas.height = 1000
    const ink = canvas.getContext('2d')
    ink.imageSmoothingQuality = 'high'
    ink.drawImage(img, 0, 0, 1600, 1000)
    return canvas.toDataURL('image/webp', 0.91).split(',')[1]
  }, readFileSync('app/build/web/dusk.webp').toString('base64'))
  save('lake.webp', Buffer.from(landscape, 'base64'))
  await tab.route('**/*', (route) => {
    const url = new URL(route.request().url())
    const file = resolve(out, '.' + url.pathname)
    if (url.origin !== 'https://build.invalid' || !file.startsWith(out + '/') || !existsSync(file))
      return route.abort()
    return route.fulfill({ path: file })
  })
  await tab.goto('https://build.invalid/index.html')
  await tab.evaluate(() => document.fonts.ready)
  await tab.addStyleTag({
    content:
      'header nav,header .open,.actions,.benefits,#motion{visibility:hidden}.hero{height:630px!important;min-height:0!important}.intro{padding-top:80px}',
  })
  await tab.screenshot({ path: out + '/share.jpg', quality: 89 })
  await tab.setContent(
    '<body style="background:#0a1624;display:grid;place-items:center;height:100vh;margin:0"><div style="width:72vw">' +
      read('site/mark.svg') +
      '</div>',
  )
  await tab.setViewportSize({ width: 192, height: 192 })
  await tab.screenshot({ path: out + '/icon-192.png' })
} finally {
  await browser.close()
}
console.log(urls.length + ' public pages built for ' + base.href)
