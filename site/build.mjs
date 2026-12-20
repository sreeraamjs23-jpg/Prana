import { profiles, channelLinks, timerAnswers, writeReadingCopies } from './discovery.mjs'
import { weave } from './weave.mjs'
import { cpSync, writeFileSync, readFileSync, mkdirSync, rmSync, existsSync } from 'node:fs'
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
cpSync('app/build/web/fonts', out + '/fonts', { recursive: true })
cpSync('app/build/web/factory.js', out + '/factory.js')
cpSync('site/media', out, { recursive: true })
for (const f of ['mark.svg', 'site.css', 'landing.js']) cpSync('site/' + f, out + '/' + f)
save('.nojekyll', '')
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
  check: 'M4 13l5 5L20 6',
  clock: 'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0M12 6v6l4 2',
  spark: 'M12 0C13 9 15 11 24 12 15 13 13 15 12 24 11 15 9 13 0 12 9 11 11 9 12 0Z',
}
const icon = (id) =>
  `<svg aria-hidden="true" viewBox="0 0 24 24" fill="${['play', 'spark'].includes(id) ? 'currentColor' : 'none'}" stroke="currentColor" stroke-width="${id === 'spark' ? 0 : 1.65}" stroke-linecap="round" stroke-linejoin="round"><path d="${paths[id]}"/></svg>`
const logo = (prefix) =>
  `<a class="logo" href="${prefix}"><img src="${prefix}mark.svg" width="45" height="45" alt="">Pranatma</a>`
const header = (p) =>
  `<a class="skip" href="#main">Skip to content</a><header class="wrap">${logo(p)}<nav id="links" aria-label="Main"><a href="${p}#exercises">Exercises</a><a href="${p}21-day-journey/">21-day journey</a><a href="${p}pranayama/">Pranayama</a><a href="${p}#faq">FAQ</a></nav><a class="open" href="${p}app/">Google Play</a><button id="menu" aria-label="Navigation menu" aria-expanded="false" aria-controls="links">${icon('menu')}${icon('close')}</button></header>`
const encoded = encodeURIComponent(base.href)
const invitation = encodeURIComponent('Take two gentle breaths with me. Try Pranatma for free.')
const shares = [
  ['X', 'https://twitter.com/intent/tweet?text=' + invitation + '&amp;url=' + encoded],
  ['WhatsApp', 'https://wa.me/?text=' + invitation + '%20' + encoded],
  ['Facebook', 'https://www.facebook.com/sharer/sharer.php?u=' + encoded],
  ['LinkedIn', 'https://www.linkedin.com/sharing/share-offsite/?url=' + encoded],
  ['Telegram', 'https://t.me/share/url?url=' + encoded + '&amp;text=' + invitation],
  ['Bluesky', 'https://bsky.app/intent/compose?text=' + invitation + '%20' + encoded],
  ['Reddit', 'https://www.reddit.com/submit?url=' + encoded + '&amp;title=' + invitation],
]
const brandProfiles = [profiles.YouTube, profiles.Instagram, profiles.X]
const footer = (p) =>
  `<footer><div class="wrap">${logo(p)}<nav aria-label="Information"><a href="${p}answers/">Help</a><a href="${p}channels/">Video</a><a href="${p}about/">About &amp; sources</a><a href="${p}app/">Android app</a><a href="${p}safety/">Safety</a><a href="${p}privacy/">Privacy</a></nav></div>
  <div class="wrap bottom"><nav aria-label="Channels">${channelLinks()}</nav>
  <button id="shareSite" aria-haspopup="dialog"><svg aria-hidden="true" viewBox="0 0 24 24" stroke="currentColor" stroke-width="1.7" fill="none"><circle cx="5" cy="12" r="3"/><circle cx="18" cy="5" r="3"/><circle cx="18" cy="19" r="3"/><path d="m8 11 7-4M8 13l7 4"/></svg>Share Pranatma</button></div>
  </footer>
  <dialog id="shareDialog" aria-labelledby="shareTitle"><button class="exit" aria-label="Close sharing">${icon('close')}</button>
  <h2 id="shareTitle">Share a quiet minute</h2><p>Only the website link is shared. Your practice stays private.</p>
  <div class="shareButtons"><button id="copySite" class="button">Copy link</button><button class="open" hidden id="nativeShare">More apps</button></div>
  <input type="text" readonly hidden aria-label="Website address" id="publicAddress" value="${base.href}"><span role="status" id="copied"></span>
  <div class="social">${shares.map(([label, href]) => `<a target="_blank" rel="noopener noreferrer" href="${href}">${label}</a>`).join('')}</div>
  <a class="filmDownload" href="${p}pranatma.mp4" download="Pranatma.mp4">Save video for Instagram or YouTube Shorts</a>
  </dialog>`
const spotlight = `<section class="wrap tips" aria-labelledby="tipTitle">
<button id="watch" aria-label="Watch Two gentle breaths, 25 seconds" aria-haspopup="dialog">
<img src="./film-cover.jpg" width="540" height="960" loading="lazy" alt=""><span>${icon('play')}</span><small>Watch · 0:25</small></button>
<div><h2 id="tipTitle">A few ways to begin</h2>
<details data-tip="pace"><summary>What if the count is too long?</summary><p>Tap <strong>Own pace</strong> in the one-minute player. The timer keeps going while you breathe naturally. Stop if you feel uncomfortable.</p></details>
<details data-tip="quiet"><summary>Can I practise with my eyes closed?</summary><p>Sit somewhere safe. Notice the air at your nose, then let the next breath come on its own. You can ignore the count.</p></details>
<details data-tip="time"><summary>Only have a minute?</summary><p>Tap <a href="#start">Try one minute</a> at the top of this page. Choose Own pace whenever you want to drop the count.</p></details>
</div></section>
<dialog id="filmDialog" aria-label="Two gentle breaths"><button class="exit" aria-label="Close video">${icon('close')}</button><video id="launchFilm" controls playsinline preload="none" width="540" height="960" src="./pranatma.mp4" aria-label="Two gentle breaths with music and on-screen instructions"><track kind="captions" srclang="en" label="English" src="./captions.vtt"></video><a href="./pranatma.mp4" download="Pranatma.mp4">Save video</a></dialog>`
const kicker = (t) => `<div class="kicker">${icon('spark')}${t}</div>`
const playLink = '<a class="button" href="../app/">Coming to Google Play this year</a>'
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
        name: 'Pranatma',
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
                { '@type': 'ListItem', position: 1, item: base.href, name: 'Pranatma' },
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
<meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>${escape(title)}</title><meta name="description" content="${escape(description)}">
${!slug && verification ? `<meta name="google-site-verification" content="${verification}">` : ''}
<link rel="alternate" type="text/plain" title="All written guides" href="${p}llms-full.txt">
<meta name="robots" content="index,follow,max-image-preview:large">
<link rel="canonical" href="${url}"><meta name="theme-color" content="#08121e">
<meta property="og:type" content="website"><meta property="og:title" content="${escape(title)}"><meta property="og:site_name" content="Pranatma"><meta property="og:description" content="${escape(description)}"><meta property="og:url" content="${url}">
<meta property="og:image" content="${link('share.jpg')}"><meta property="og:image:alt" content="Pranatma’s golden breathing guide above a mountain lake"><meta name="twitter:card" content="summary_large_image">
<link rel="icon" type="image/svg+xml" href="${p}mark.svg"><link rel="apple-touch-icon" href="${p}icon-192.png">
<link rel="preload" href="${p}fonts/lora-latin-wght-normal.woff2" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="${p}site.css">
<script type="application/ld+json">${JSON.stringify(data).replaceAll('<', '\\u003c')}</script>
${slug ? '' : '<script defer src="./factory.js"></script>'}<script defer src="${p}landing.js"></script></head>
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
<div id="result" hidden><p>Let the next breath come on its own.</p><button id="done" class="button">Done</button></div></div></dialog>`
page(
  '',
  'Free Breathing Exercises & Pranayama Timer | Pranatma',
  'Try one minute of guided breathing. Read free pranayama guides for focus, stress and sleep. Pranatma is coming to Google Play this year.',
  `
<section class="hero"><div class="wrap split">
<div class="intro">${kicker('Free breathing exercises')}<h1>Breathe in.<br><em>Let go.</em></h1>
<p>Try a minute of guided breathing. Choose a pranayama exercise for focus, a quiet break or bedtime.</p>
<div class="actions"><button id="start" class="button">${icon('play')}Try one minute</button><a href="#exercises">Explore exercises</a></div>
<div class="benefits">${['Free forever', 'No ads', 'No sign-up'].map((t) => `<span>${icon('check')}${t}</span>`).join('')}</div></div>
<button id="orb" aria-label="Start one minute of guided breathing"><picture><source media="(max-width: 750px)" srcset="./small.webp"><img class="threads" src="./loom.webp" width="1080" height="1080" alt="" fetchpriority="high"></picture><img src="./mark.svg" alt=""></button></div></section>
<noscript><p class="wrap">Enable JavaScript for the breathing timer. All written guides are available below.</p></noscript>
<section id="exercises" class="wrap section"><div class="row"><h2>Choose your practice</h2><div class="chips filters" aria-label="Filter exercises" role="group">${['All', 'Unwind', 'Focus', 'Sleep'].map((t) => `<button data-filter="${t}" aria-pressed="${t === 'All'}">${t}</button>`).join('')}</div></div>
<div id="cards">${cards}</div><button class="more" id="moreGuides" aria-controls="cards" hidden>View all 8 guides</button></section>
<section class="journey wrap"><div>${kicker('My Path')}<h2>21 days, at your pace.</h2><p>In the upcoming Android app, choose a character and follow one lesson a day. Take a day off whenever you need.</p><a href="./21-day-journey/" class="open">See the journey</a></div><div id="portrait" aria-hidden="true"></div></section>
<section class="wrap section features"><div>${kicker('Pranatma for Android')}<h2>Coming to Google Play this year.</h2><p>Choose a rhythm on the <a href="./breathing-timer/">breathing timer</a>. Follow the light, or let a flute or bell guide you with your eyes closed.</p><a class="more" href="./app/">See the Android preview</a></div><div><h3>Bloom or Wave</h3><p>Switch views mid-breath, use a still guide or dim the screen.</p><h3>Private practice history</h3><p>Keep a record of your sessions and how you felt afterwards on your phone.</p><h3>Offline practice</h3><p>Use the timer and lessons without an internet connection.</p></div></section>
<section class="wrap section faq" id="faq"><h2>Common questions</h2>${questions(faq)}<p>Practise seated somewhere safe. Never while driving or in water. <a href="./safety/">Read the safety guide</a>.</p></section>${spotlight}${player}`,
  [qa(faq)],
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
      ? `${name} (${technique}) | Pranatma`
      : `${name} · ${n}-minute guided exercise | Pranatma`,
    answer.length <= 165 ? answer : answer.split('. ')[0] + '.',
    article(
      type + ' · ' + n + ' min',
      name,
      `<p class="lead">${sub}</p><h2>${q}</h2><p>${answer}</p>
 <h2>How to practise</h2><ol>${steps.map((step) => '<li>' + step + '</li>').join('')}</ol>${caution}
 ${playLink}<h2>${question}</h2><p>${response}</p>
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
    title + ' | Pranatma',
    description,
    article('Pranatma', heading, '<p class="lead">' + description + '</p>' + body),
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
 ${playLink}<h2>What makes the journey personal?</h2><p>Choose an intention and the time you have. Your answers suggest a portrait and a starting practice. You can browse all six characters and change your choice. They are creative prompts, never a health assessment.</p>
 <h2>How the 21 days work</h2><ol><li>Try three gentle breaths or begin a daily lesson. Choose your own pace if counting feels uncomfortable.</li><li>Return to My Path for the next lesson. You can shorten a lesson to one minute.</li><li>See your progress in History. Only the first trial or a daily lesson advances the journey, once per local day. Missed days cost nothing.</li></ol>${caution}`,
)
info(
  'about',
  'About, evidence and sources',
  'Why Pranatma exists',
  'Pranatma is an independent, free breathing studio for adults. It pairs gentle practices rooted in Indian yoga with a visual timer you can adjust.',
  `
<h2>Our approach</h2><p>Follow the opening petals as you breathe in and the closing petals as you breathe out. We keep all exercises open to everyone. There are no ads, accounts or paid plans.</p>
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
  'The one-minute preview runs in your browser. It does not save a session log or send breathing data to a server.',
  `<h2>What does the Android app save?</h2><p>The upcoming app keeps your settings, character, lessons, practice dates, duration, rhythm and optional feelings on your device. There is no account, advertising, analytics or cloud backup. Anyone who can unlock the device may see the record.</p>
  <p>Quiz answers and exhale timings are discarded. The timer uses touch, without a camera or microphone.</p>
  <h2>Connections and sharing</h2><p>The web host may log IP addresses, browser details and requested pages. The share button sends the public site address. Social platforms and external sources have their own privacy policies.</p>
  <h2>How do I delete my data?</h2><p>In the Android app, open Settings, then Reset local data and Erase local data. If you used the earlier web app, its records may still be in your browser. Clearing this site’s browser data removes them permanently.</p>`,
)
page(
  'app',
  'Pranatma for Android | Coming to Google Play this year',
  'Pranatma is coming to Google Play this year. Preview the free Android breathing app with a 21-day journey, custom timer and offline exercises.',
  `<section class="wrap release">
  <div>${kicker('Pranatma for Android')}<h1>Coming to <span>Google Play</span> <em>this year.</em></h1>
  <p>Follow the light through a single breath or build a daily practice over 21 days. Free to use. No ads. No account.</p>
  <p>We’ll share the release date on <a href="${profiles.Instagram}">Instagram</a> and <a href="${profiles.YouTube}">YouTube</a>.</p>
  <a class="button" href="../#exercises">Explore free exercises</a></div>
  <img src="../small.webp" alt="" width="540" height="540"></section>`,
)
mkdirSync(out + '/install')
save(
  'install/index.html',
  `<!doctype html><html lang="en"><head><meta charset="utf-8"><title>Pranatma for Android</title><link rel="canonical" href="${link('app/')}"><meta http-equiv="refresh" content="0;url=../app/"></head><body><a href="../app/">Coming to Google Play this year</a></body></html>`,
)
cpSync('site/service.js', out + '/app/sw.js')
page(
  'answers',
  'Pranatma guide | Timer, 21-day path and practice history',
  timerAnswers[0][1],
  article(
    'Quick answers',
    'How to use Pranatma',
    timerAnswers.map(([q, a]) => `<h2>${q}</h2><p>${a}</p>`).join('') +
      `<h2>Choose a starting point</h2><p>Try the <a href="../breathing-timer/">custom timer</a>, begin the <a href="../21-day-journey/">21-day journey</a> or read the <a href="../pranayama/">beginner’s guide to pranayama</a>.</p>
    <p><a href="../llms-full.txt">Read all guides in plain text</a> · <a href="../privacy/">Privacy</a> · <a href="../safety/">Safety</a></p>`,
  ),
  [qa(timerAnswers)],
)
info(
  'breathing-timer',
  'Breathing timer with visual and sound cues for Android',
  'Set a breathing timer',
  'Choose how long to breathe in and out, or use your own pace. The upcoming Android timer uses optional sound, a moving light and no breath holds.',
  `${playLink}
  <h2>How do I set a custom rhythm?</h2>
  <ol><li>Open Studio. Tap the exercise name to choose a technique, or select Adjust rhythm to change the timing.</li>
  <li>Set the inhale and exhale in seconds. Choose the session target and check the estimated length.</li>
  <li>Tap Use this rhythm, then begin when you are ready. If counts are off, you can keep breathing naturally.</li></ol>
  <h2>How many breaths fit in a minute?</h2>
  <p>One cycle is an inhale and an exhale. Three seconds in and three out takes six seconds, so ten cycles take a minute. Choose a pace that feels easy. Try <a href="../#start">one minute</a> on the homepage and choose Own pace.</p>
  ${caution}
  <h2>Can I follow sound instead?</h2><p>Open Settings and choose Sound. Preview a cue at low volume. If you prefer silence, follow Bloom or Wave on screen.</p>
  <p>See <a href="../answers/">how to find a completed session</a> or <a href="../app/">preview the Android app</a>.</p>`,
)
info(
  'channels',
  'Pranatma video and social links',
  'Two gentle breaths',
  'Take 25 seconds to follow the light. Breathe at your own pace and stop if you feel uncomfortable.',
  `<video class="short-film" controls playsinline preload="none" poster="../film-cover.jpg" src="../pranatma.mp4"><track kind="captions" srclang="en" label="English" src="../captions.vtt"></video>
  <details><summary>Read the video transcript</summary><p>Two gentle breaths. Go at your own pace. Breathe in gently, then out. Breathe in gently, then out. Six characters. A 21-day practice. Or choose a single minute. Pranatma. Free breathing exercises. No ads. No sign-up. Coming to Google Play this year.</p></details>
  <h2>Follow @layarabreath</h2><p><a href="${profiles.Instagram}">Instagram</a> · <a href="${profiles.YouTube}">YouTube</a> · <a href="${profiles.X}">X</a></p>
  <h2>Writing</h2><p>Follow <a href="${profiles.Substack}">@sreeraamjs on Substack</a>.</p>`,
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
  `<!doctype html><html lang="en"><meta charset="utf-8"><meta name="robots" content="noindex"><title>Page not found | Pranatma</title><h1>We couldn’t find that page.</h1><a href="${base.pathname}">Return to Pranatma</a></html>`,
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
      'header nav,header .open,.actions,.benefits{visibility:hidden}.hero{height:630px!important;min-height:0!important}.intro{padding-top:80px}',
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
