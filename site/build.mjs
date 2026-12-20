import { profiles, channelLinks, timerAnswers, writeReadingCopies } from './discovery.mjs'
import { weave } from './weave.mjs'
import {
  cpSync,
  writeFileSync,
  readFileSync,
  readdirSync,
  mkdirSync,
  rmSync,
  existsSync,
} from 'node:fs'
import { createHash } from 'node:crypto'
import { resolve } from 'node:path'

import { chromium } from 'playwright-core'
import { practices, faq, references } from './content.mjs'

const base = new URL(process.env.SITE_URL || 'https://breathloom.pearlypheasant65.chatgpt.site/')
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
cpSync('app/build/web', out + '/app', { recursive: true })
cpSync('site/media', out, { recursive: true })
for (const f of ['mark.svg', 'site.css', 'landing.js']) cpSync('site/' + f, out + '/' + f)
save('.nojekyll', '')
const pages = []
const appGuide =
  '<h1>Breathloom breathing timer</h1><p>Use Studio to set your rhythm, Explore to try a short breathing exercise or My Path to follow 21 daily lessons. The timer needs JavaScript.</p><p><a href="../breathing-timer/">Timer instructions</a> · <a href="../answers/">Practice questions</a> · <a href="../">Read written guides</a></p>'
const appInfo = {
  url: link('app/'),
  title: 'Breathloom — Breath Studio',
  description:
    'Use a free breathing timer with adjustable inhale and exhale times, visual and audio cues, and a private practice history.',
  body: appGuide,
}
const software = {
  '@context': 'https://schema.org',
  '@type': 'WebApplication',
  '@id': link('app/#software'),
  name: 'Breathloom',
  url: appInfo.url,
  description: appInfo.description,
  applicationCategory: 'HealthApplication',
  operatingSystem: 'Web',
  isAccessibleForFree: true,
  offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD' },
}
const verification = process.env.GOOGLE_SITE_VERIFICATION || ''
if (verification && !/^[A-Za-z0-9_-]{10,180}$/.test(verification))
  throw Error('Invalid Google site verification value')
save(
  'app/index.html',
  read(out + '/app/index.html')
    .replace(
      '<body>',
      `<body><noscript><style>body{display:block!important;overflow:auto!important;padding:24px}body>:not(noscript){display:none!important}a{color:inherit}</style>${appGuide}</noscript>`,
    )
    .replace(
      '</head>',
      `<meta name="description" content="${appInfo.description}"><link rel="canonical" href="${appInfo.url}">
<meta property="og:title" content="${appInfo.title}"><meta property="og:image" content="${link('share.jpg')}"><meta property="og:url" content="${appInfo.url}">
<script type="application/ld+json">${JSON.stringify(software)}</script>
<link rel="manifest" href="manifest.webmanifest"><link rel="apple-touch-icon" href="icon-192.png">
<link rel="icon" href="icon-192.png"><script defer src="install.js"></script></head>`,
    ),
)
save(
  'app/install.js',
  `if('serviceWorker' in navigator && location.protocol!=='file:') navigator.serviceWorker.register('./sw.js').catch(()=>{})`,
)
save(
  'app/manifest.webmanifest',
  JSON.stringify({
    name: 'Breathloom — Breathing Exercises',
    short_name: 'Breathloom',
    description: 'Free guided breathing exercises and pranayama.',
    id: './',
    start_url: './',
    scope: './',
    display: 'standalone',
    background_color: '#09121d',
    theme_color: '#09121d',
    icons: [192, 512].map((n) => ({
      src: 'icon-' + n + '.png',
      sizes: n + 'x' + n,
      type: 'image/png',
    })),
  }),
)
const paths = {
  arrow: 'M4 12h16m-7-7 7 7-7 7',
  up: 'M5 19 19 5M6 5h13v13',
  down: 'M12 3v17m-7-7 7 7 7-7',
  menu: 'M3 8h18M3 16h18',
  close: 'M5 5l14 14M5 19 19 5',
  play: 'M6 4Q6 2 8 3L21 11Q23 12 21 13L8 21Q6 22 6 20Z',
  check: 'M4 13l5 5L20 6',
  clock: 'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0M12 6v6l4 2',
  spark: 'M12 0C13 9 15 11 24 12 15 13 13 15 12 24 11 15 9 13 0 12 9 11 11 9 12 0Z',
}
const icon = (id) =>
  `<svg aria-hidden="true" viewBox="0 0 24 24" fill="${['play', 'spark'].includes(id) ? 'currentColor' : 'none'}" stroke="currentColor" stroke-width="${id === 'spark' ? 0 : 1.65}" stroke-linecap="round" stroke-linejoin="round"><path d="${paths[id]}"/></svg>`
const logo = (prefix) =>
  `<a class="logo" href="${prefix}"><img src="${prefix}mark.svg" width="45" height="45" alt="">Breathloom</a>`
const header = (p) =>
  `<a class="skip" href="#main">Skip to content</a><header class="wrap">${logo(p)}<nav id="links" aria-label="Main"><a href="${p}#exercises">Exercises</a><a href="${p}21-day-journey/">21-day journey</a><a href="${p}pranayama/">Pranayama</a><a href="${p}#faq">FAQ</a></nav><a class="open" href="${p}app/">Open app</a><button id="menu" aria-label="Navigation menu" aria-expanded="false" aria-controls="links">${icon('menu')}${icon('close')}</button></header>`
const encoded = encodeURIComponent(base.href)
const invitation = encodeURIComponent('Take two gentle breaths with me. Try Breathloom for free.')
const shares = [
  ['X', 'https://twitter.com/intent/tweet?text=' + invitation + '&amp;url=' + encoded],
  ['WhatsApp', 'https://wa.me/?text=' + invitation + '%20' + encoded],
  ['Facebook', 'https://www.facebook.com/sharer/sharer.php?u=' + encoded],
  ['LinkedIn', 'https://www.linkedin.com/sharing/share-offsite/?url=' + encoded],
  ['Telegram', 'https://t.me/share/url?url=' + encoded + '&amp;text=' + invitation],
  ['Bluesky', 'https://bsky.app/intent/compose?text=' + invitation + '%20' + encoded],
  ['Reddit', 'https://www.reddit.com/submit?url=' + encoded + '&amp;title=' + invitation],
]
const brandProfiles = [profiles.YouTube, profiles.Instagram, profiles.X].filter(Boolean)
const footer = (p) =>
  `<footer><div class="wrap">${logo(p)}<nav aria-label="Information"><a href="${p}answers/">Help</a><a href="${p}channels/">Video</a><a href="${p}about/">About &amp; sources</a><a href="${p}install/">Install app</a><a href="${p}safety/">Safety</a><a href="${p}privacy/">Privacy</a></nav></div>
  <div class="wrap bottom"><nav aria-label="Channels">${channelLinks(p)}</nav>
  <button id="shareSite" aria-haspopup="dialog"><svg aria-hidden="true" viewBox="0 0 24 24" stroke="currentColor" stroke-width="1.7" fill="none"><circle cx="5" cy="12" r="3"/><circle cx="18" cy="5" r="3"/><circle cx="18" cy="19" r="3"/><path d="m8 11 7-4M8 13l7 4"/></svg>Share Breathloom</button></div>
  </footer>
  <dialog id="shareDialog" aria-labelledby="shareTitle"><button class="exit" aria-label="Close sharing">${icon('close')}</button>
  <h2 id="shareTitle">Share a quiet minute</h2><p>Only the website link is shared. Your practice stays private.</p>
  <div class="shareButtons"><button id="copySite" class="button">Copy link</button><button class="open" hidden id="nativeShare">More apps</button></div>
  <input type="text" readonly hidden aria-label="Website address" id="publicAddress" value="${base.href}"><span role="status" id="copied"></span>
  <div class="social">${shares.map(([label, href]) => `<a target="_blank" rel="noopener noreferrer" href="${href}">${label}</a>`).join('')}</div>
  <a class="filmDownload" href="${p}breathloom.mp4" download="Breathloom.mp4">Save video for Instagram or YouTube Shorts</a>
  </dialog>`
const spotlight = `<section class="wrap tips" aria-labelledby="tipTitle">
<button id="watch" aria-label="Watch Two gentle breaths, 25 seconds" aria-haspopup="dialog">
<img src="./film-cover.jpg" width="540" height="960" loading="lazy" alt=""><span>${icon('play')}</span><small>Watch · 0:25</small></button>
<div><h2 id="tipTitle">A few ways to begin</h2>
<details data-tip="pace"><summary>What if the count is too long?</summary><p>Tap <strong>Own pace</strong> in the one-minute player. The timer keeps going while you breathe naturally. Stop if you feel uncomfortable.</p></details>
<details data-tip="quiet"><summary>Can I practise with my eyes closed?</summary><p>In <a href="./app/#studio">Studio</a>, open Settings and choose Sound. Preview a quiet cue at low volume. Practise seated somewhere safe.</p></details>
<details data-tip="time"><summary>Only have a minute?</summary><p>Choose <a href="./app/#practice=minute">One quiet minute</a> in Explore. A finished session appears in My Path → History without moving you ahead a lesson.</p></details>
</div></section>
<dialog id="filmDialog" aria-label="Two gentle breaths"><button class="exit" aria-label="Close video">${icon('close')}</button><video id="launchFilm" controls playsinline preload="none" width="540" height="960" src="./breathloom.mp4" aria-label="Two gentle breaths with music and on-screen instructions"><track kind="captions" srclang="en" label="English" src="./captions.vtt"></video><a href="./breathloom.mp4" download="Breathloom.mp4">Save video</a></dialog>`
const kicker = (t) => `<div class="kicker">${icon('spark')}${t}</div>`
const open = (dest, label) =>
  `<a class="button" href="../app/#${dest}">${label} ${icon('arrow')}</a>`
const escape = (s) => s.replaceAll('&', '&amp;').replaceAll('"', '&quot;').replaceAll('<', '&lt;')
const urls = []
function page(slug, title, description, body, extras = []) {
  const p = slug ? '../' : './',
    url = link(slug ? slug + '/' : '')
  urls.push(url)
  pages.push({ url, title, description, body })
  const data = {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'WebSite',
        '@id': link('#website'),
        name: 'Breathloom',
        url: base.href,
        ...(brandProfiles.length ? { sameAs: brandProfiles } : {}),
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
                { '@type': 'ListItem', position: 1, item: base.href, name: 'Breathloom' },
                { '@type': 'ListItem', position: 2, name: title, item: url },
              ],
            },
          ]
        : []),
      ...extras,
    ],
  }
  if (slug) mkdirSync(out + '/' + slug)
  save(
    (slug ? slug + '/' : '') + 'index.html',
    `<!doctype html><html lang="en"><head>
<meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>${escape(title)}</title><meta name="description" content="${escape(description)}">
${!slug && verification ? `<meta name="google-site-verification" content="${verification}">` : ''}
<link rel="alternate" type="text/plain" title="All written guides" href="${p}llms-full.txt">
<meta name="robots" content="index,follow,max-image-preview:large">
<link rel="canonical" href="${url}"><meta name="theme-color" content="#08121e">
<meta property="og:type" content="website"><meta property="og:title" content="${escape(title)}"><meta property="og:site_name" content="Breathloom"><meta property="og:description" content="${escape(description)}"><meta property="og:url" content="${url}">
<meta property="og:image" content="${link('share.jpg')}"><meta property="og:image:alt" content="Breathloom’s golden breathing guide above a mountain lake"><meta name="twitter:card" content="summary_large_image">
<link rel="icon" type="image/svg+xml" href="${p}mark.svg"><link rel="apple-touch-icon" href="${p}app/icon-192.png">
<link rel="preload" href="${p}app/fonts/lora-latin-wght-normal.woff2" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="${p}site.css">
<script type="application/ld+json">${JSON.stringify(data).replaceAll('<', '\\u003c')}</script>
${slug ? '' : '<script defer src="./app/factory.js"></script>'}<script defer src="${p}landing.js"></script></head>
<body class="${slug ? 'inner' : 'home'}">${header(p)}<main id="main">${body}</main>${footer(p)}</body></html>`,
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
const cards = practices
  .map(
    ([slug, title, sub, category, n], i) =>
      `<a class="card scene${i}" data-category="${category}" href="./${slug}/"><div class="picture"><span>${icon('clock')} ${n} min</span><i></i></div><div class="caption"><div><h3>${title}</h3><span>${sub}</span></div>${icon('up')}</div></a>`,
  )
  .join('')
const player = `<dialog id="player" aria-labelledby="sessionTitle"><div class="session">
<button class="exit" aria-label="End practice" id="end">${icon('close')}</button>
<div id="sessionTitle">One minute of equal breathing</div>
<div class="guide"><canvas id="bloom" aria-hidden="true"></canvas><div><strong id="phase" aria-live="polite"></strong><span id="count"></span></div></div>
<div id="controls"><p>Keep it gentle. Stop if you feel dizzy or uncomfortable.</p><div><button class="button" id="pause">Pause</button><button id="natural" class="open">Own pace</button></div><small id="left"></small></div>
<div id="result" hidden><p>How do you feel? <small>Optional</small></p><div class="chips">${['Calmer', 'Energised', 'Same', 'Uncomfortable'].map((v) => `<button data-feeling="${v}" aria-pressed="false">${v}</button>`).join('')}</div><p id="status" role="status"></p><button id="done" class="button">Done</button></div></div></dialog>`
page(
  '',
  'Free Breathing Exercises & Pranayama Timer | Breathloom',
  'Try one minute of guided breathing. Explore free pranayama exercises for focus, stress and sleep, a custom timer and a 21-day journey. No sign-up.',
  `
<section class="hero"><div class="wrap split">
<div class="intro">${kicker('Free breathing exercises')}<h1>Breathe in.<br><em>Let go.</em></h1>
<p>Try a minute of guided breathing. Choose a pranayama exercise for focus, a quiet break or bedtime.</p>
<div class="actions"><button id="start" class="button">${icon('play')}Start breathing</button><a href="#exercises">Explore exercises</a></div>
<div class="benefits">${['Free forever', 'No ads', 'No sign-up'].map((t) => `<span>${icon('check')}${t}</span>`).join('')}</div></div>
<button id="orb" aria-label="Start one minute of guided breathing"><picture><source media="(max-width: 750px)" srcset="./small.webp"><img class="threads" src="./loom.webp" width="1080" height="1080" alt="" fetchpriority="high"></picture><img src="./mark.svg" alt=""></button></div></section>
<noscript><p class="wrap">Enable JavaScript for the breathing timer. All written guides are available below.</p></noscript>
<section id="exercises" class="wrap section"><div class="row"><h2>Choose your practice</h2><div class="chips filters" aria-label="Filter exercises" role="group">${['All', 'Unwind', 'Focus', 'Sleep'].map((t) => `<button data-filter="${t}" aria-pressed="${t === 'All'}">${t}</button>`).join('')}</div></div>
<div id="cards">${cards}</div><button class="more" id="moreGuides" aria-controls="cards" hidden>View all 8 guides</button></section>
<section class="journey wrap"><div>${kicker('My Path')}<h2>21 days, at your pace.</h2><p>Choose a character and follow one guided lesson a day. Take a day off whenever you need. Your place is saved on this device.</p><a href="./21-day-journey/" class="open">See the journey</a></div><div id="portrait" aria-hidden="true"></div></section>
<section class="wrap section features"><div>${kicker('Breath Studio')}<h2>Make it your own.</h2><p>Set a rhythm on the <a href="./breathing-timer/">breathing timer</a>, choose a colour and follow the light. Or close your eyes and let a flute, bell or a soft pulse guide you.</p><a class="more" href="./app/#studio">Open the custom timer</a></div><div><h3>Bloom or Wave</h3><p>Switch views mid-breath, use a still guide or dim the screen.</p><h3>Private practice history</h3><p>See each completed session and how you felt afterward. It stays in this browser.</p><h3>Take it offline</h3><p><a href="./install/">Add Breathloom to your home screen</a> for a quiet break anywhere.</p></div></section>
<section class="wrap section faq" id="faq"><h2>Common questions</h2>${questions(faq)}<p>Practise seated somewhere safe. Never while driving or in water. <a href="./safety/">Read the safety guide</a>.</p></section>${spotlight}${player}`,
  [software, qa(faq)],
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
  const related = practices[(i + 1) % practices.length]
  const technique = {
    'sama-vritti': 'Sama Vritti',
    'anulom-vilom': 'Anulom Vilom',
    bhramari: 'Bhramari',
  }[id]
  page(
    slug,
    technique
      ? `${name} (${technique}) | Breathloom`
      : `${name} · ${n}-minute guided exercise | Breathloom`,
    answer.length <= 165 ? answer : answer.split('. ')[0] + '.',
    article(
      type + ' · ' + n + ' min',
      name,
      `<p class="lead">${sub}</p><h2>${q}</h2><p>${answer}</p>
 <h2>How to practise</h2><ol>${steps.map((step) => '<li>' + step + '</li>').join('')}</ol>${caution}
 ${open('practice=' + id, 'Try the guided exercise')}<h2>${question}</h2><p>${response}</p>
 <h2>Background reading</h2>${sources([3, 4].includes(i) ? [1, 2] : [0, 2])}<p>Try next · <a href="../${related[0]}/">${related[1]}</a></p>`,
    ),
    [
      {
        '@type': 'HowTo',
        name,
        description: answer,
        totalTime: 'PT' + n + 'M',
        url: link(slug + '/'),
        step: steps.map((text, i) => ({ '@type': 'HowToStep', position: i + 1, text })),
      },
    ],
  )
}
const info = (slug, title, heading, description, body) =>
  page(
    slug,
    title + ' | Breathloom',
    description,
    article('Breathloom', heading, '<p class="lead">' + description + '</p>' + body),
  )
info(
  'pranayama',
  'Pranayama for beginners',
  'What is pranayama?',
  'Pranayama is the practice of working with the breath in yoga. Beginners can start by noticing the breath, then gently matching the length of each inhale and exhale.',
  `<h2>Where to begin</h2><p>Start with <a href="../equal-breathing/">Sama Vritti</a> for an even rhythm. Try <a href="../alternate-nostril-breathing/">Anulom Vilom</a> to alternate nostrils or <a href="../humming-bee-breath/">Bhrāmarī</a> for a gentle hum.</p><h2>Why are there no holds?</h2><p>Some traditions include breath retention. These introductory practices keep the breath moving and leave advanced techniques to qualified instruction.</p>${caution}<h2>Origins</h2><p>Patañjali’s Yoga Sūtras II.49–50 discuss breathing after posture, including duration and count. Our timings are modern suggestions. The Common Yoga Protocol describes alternate nostril and humming practices on pages 35–38.</p>${sources([1, 4])}`,
)
info(
  '21-day-journey',
  'Free 21-day breathing journey',
  'A daily breathing practice',
  'Choose one of six illustrated characters and follow a free 21-day breathing journey. Start with three breaths and adapt the pace as you go.',
  `
 ${open('discover', 'Find my character')}<h2>What makes the journey personal?</h2><p>Choose an intention and the time you have. Your answers suggest a portrait and a starting practice. You can <a href="../app/#characters">browse all six characters</a> and change your choice. They are creative prompts, never a health assessment.</p>
 <h2>How the 21 days work</h2><ol><li>Try three gentle breaths or begin a daily lesson. Choose your own pace if counting feels uncomfortable.</li><li>Return to My Path for the next lesson. You can shorten a lesson to one minute.</li><li>See your progress in History. Only the first trial or a daily lesson advances the journey, once per local day. Missed days cost nothing.</li></ol>${caution}`,
)
info(
  'about',
  'About, evidence and sources',
  'Why Breathloom exists',
  'Breathloom is an independent, free breathing studio for adults. It pairs gentle practices rooted in Indian yoga with a visual timer you can adjust.',
  `
<h2>Our approach</h2><p>Breathloom takes its name from the strands of light that open and gather with each breath. We keep all exercises open to everyone. There are no ads, accounts or paid plans.</p>
<p>Our <a href="../pranayama/">pranayama guide</a> explains the traditional influences. The optional reflection after a session takes inspiration from introspection in Vethathiri Maharishi’s SKY Yoga. We teach no initiation or advanced practices. No endorsement is implied.</p>
<h2>What does research say?</h2><p>A 2023 review by Fincham and colleagues pooled 12 randomised studies of self-reported stress in 785 adults. The average improvement was small to moderate. The studies varied and the authors identified risks of bias. These findings do not establish a benefit from this app or any individual rhythm.</p>
<h2>References</h2>${sources([0, 1, 2, 3, 4, 5])}${caution}`,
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
  'Your practice is private',
  'Breathloom keeps your practice history and preferences in local storage on this device. There is no account, advertising, analytics or cloud backup.',
  `
<h2>What gets saved?</h2><p>Settings, the last rhythm, selected character, daily anchor, comfort choices, practice dates, completed lessons and recent completion IDs stay here. Sessions include the practice, source, time, duration, pace and any feeling you select. The one-minute guide shares this history with Studio on the same site.</p>
<p>Quiz answers and exhale timings are discarded. The timer uses touch, without a camera or microphone. Anyone with access to your unlocked browser profile may see your saved practice.</p>
<h2>Connections and sharing</h2><p>Your web host may log ordinary requests including IP address, browser details and requested pages. The app sends no practice log or quiz answers to a server. Its offline cache holds app files. External research sites have their own policies. If you export an invitation, copies may remain in the receiving app or your downloads.</p>
<h2>How do I delete my data?</h2><p>In the <a href="../app/#studio">app</a>, open Settings → Reset local data → Erase local data. Clear this site’s browser data to remove cached files as well. Repeat separately for other browsers or devices. Entries have no automatic expiry. Clearing data, uninstalling or running out of storage may lose progress.</p>`,
)
info(
  'install',
  'Install the free breathing app',
  'Practise offline',
  'Open Breathloom in your browser, then add the web app to your home screen. No app store or account is required.',
  `
${open('studio', 'Open Breathloom')}<h2>Android and desktop</h2><p>Open the app in Chrome. Use the browser menu and select Install app or Add to Home screen. On desktop, look for the install icon in the address bar.</p>
<h2>iPhone and iPad</h2><p>Open the app in Safari. Choose Share, then Add to Home Screen and confirm. Open it once from the new icon while online.</p>
<h2>How do I check offline access?</h2><p>Let the app load completely on a secure connection. Switch on airplane mode and reopen it. The timer, lessons and sounds work locally on supported browsers. The website guides and external references still require a connection. Browser storage can be cleared, and separate installations may have separate histories.</p>`,
)
page(
  'answers',
  'Breathloom guide | Timer, 21-day path and practice history',
  timerAnswers[0][1],
  article(
    'Quick answers',
    'How to use Breathloom',
    timerAnswers.map(([q, a]) => `<h2>${q}</h2><p>${a}</p>`).join('') +
      `<h2>Choose a starting point</h2><p>Try the <a href="../breathing-timer/">custom timer</a>, begin the <a href="../21-day-journey/">21-day journey</a> or read the <a href="../pranayama/">beginner’s guide to pranayama</a>.</p>
    <p><a href="../llms-full.txt">Read all guides in plain text</a> · <a href="../privacy/">Privacy</a> · <a href="../safety/">Safety</a></p>`,
  ),
  [qa(timerAnswers)],
)
info(
  'breathing-timer',
  'Free online breathing timer with visual and sound cues',
  'Set a breathing timer',
  'Choose how long to breathe in and out, or use your own pace. The timer works in your browser with optional sound, a moving light and no breath holds.',
  `${open('studio', 'Open the breathing timer')}
  <h2>How do I set a custom rhythm?</h2>
  <ol><li>Open Studio. Tap the exercise name to choose a technique, or select Adjust rhythm to change the timing.</li>
  <li>Set the inhale and exhale in seconds. Choose the session target and check the estimated length.</li>
  <li>Tap Use this rhythm, then begin when you are ready. If counts are off, you can keep breathing naturally.</li></ol>
  <h2>How many breaths fit in a minute?</h2>
  <p>One cycle is an inhale and an exhale. Three seconds in and three out takes six seconds, so ten cycles take a minute. Choose a pace that feels easy. You can also take <a href="../app/#practice=minute">one uncounted minute</a>.</p>
  ${caution}
  <h2>Can I follow sound instead?</h2><p>Open Settings and choose Sound. Preview a cue at low volume. If you prefer silence, follow Bloom or Wave on screen.</p>
  <p>See <a href="../answers/">how to find a completed session</a> or <a href="../install/">save the timer for offline use</a>.</p>`,
)
info(
  'channels',
  'Breathloom video and social links',
  'Two gentle breaths',
  'Take 25 seconds to follow the light. Breathe at your own pace and stop if you feel uncomfortable.',
  `<video class="short-film" controls playsinline preload="none" poster="../film-cover.jpg" src="../breathloom.mp4"><track kind="captions" srclang="en" label="English" src="../captions.vtt"></video>
  <details><summary>Read the video transcript</summary><p>Two gentle breaths. Go at your own pace. Breathe in gently, then out. Breathe in gently, then out. Six characters. A 21-day practice. Or choose a single minute. Breathloom. Free breathing exercises. No ads. No sign-up.</p></details>
  <h2 id="youtube">YouTube</h2><p>${profiles.YouTube ? '<a href="' + profiles.YouTube + '">Watch on YouTube</a>' : 'You can watch the short film here or <a href="../breathloom.mp4" download="Breathloom.mp4">save the video</a>.'}</p>
  <h2 id="instagram">Instagram</h2><p>${profiles.Instagram ? '<a href="' + profiles.Instagram + '">Follow on Instagram</a>' : '<a href="../film-cover.jpg" download="Breathloom.jpg">Save the vertical cover</a> for a story.'}</p>
  <h2 id="x">X</h2><p>${profiles.X ? '<a href="' + profiles.X + '">Follow on X</a>' : ''} <a href="${shares[0][1]}" rel="noopener noreferrer">Share a breathing break on X</a>.</p>
  <h2>Writing</h2><p>Follow <a href="${profiles.Substack}">@sreeraamjs on Substack</a>.</p>`,
)

pages.push(appInfo)
urls.push(appInfo.url)
save('robots.txt', 'User-agent: *\nAllow: /\nSitemap: ' + link('sitemap.xml') + '\n')
save(
  'sitemap.xml',
  '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">' +
    urls.map((url) => '<url><loc>' + url + '</loc></url>').join('\n') +
    '</urlset>',
)
save(
  '404.html',
  `<!doctype html><html lang="en"><meta charset="utf-8"><meta name="robots" content="noindex"><title>Page not found | Breathloom</title><h1>We couldn’t find that page.</h1><a href="${base.pathname}">Return to Breathloom</a></html>`,
)
// Produce share and install images from the same local artwork as the shipped site.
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
  const landscape = await tab.evaluate(
    async (data) => {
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
    },
    readFileSync(out + '/app/dusk.webp').toString('base64'),
  )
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
      'header nav,header .open,.actions,.benefits{visibility:hidden}.hero{height:630px!important;min-height:0!important}.intro{padding-top:80px}',
  })
  await tab.screenshot({ path: out + '/share.jpg', quality: 89 })
  await tab.setContent(
    '<body style="background:#0a1624;display:grid;place-items:center;height:100vh;margin:0"><div style="width:72vw">' +
      read('site/mark.svg') +
      '</div>',
  )
  for (const width of [192, 512]) {
    await tab.setViewportSize({ width, height: width })
    await tab.screenshot({ path: out + '/app/icon-' + width + '.png' })
  }
} finally {
  await browser.close()
}
const files = readdirSync(out + '/app', { recursive: true, withFileTypes: true })
  .filter((f) => f.isFile())
  .map(
    (f) =>
      f.parentPath.slice((out + '/app').length + 1) +
      (f.parentPath === out + '/app' ? '' : '/') +
      f.name,
  )
  .sort()
const hash = createHash('sha256').update(read('site/service.js'))
for (const file of files) hash.update(file).update(readFileSync(out + '/app/' + file))
save(
  'app/sw.js',
  read('site/service.js')
    .replace('__VERSION__', hash.digest('hex').slice(0, 16))
    .replace('__FILES__', JSON.stringify(['./', ...files])),
)
console.log(urls.length + ' static pages and offline app built for ' + base.href)
