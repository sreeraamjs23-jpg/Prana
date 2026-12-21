'use strict'
const wellnessNotice = 'This app is not a medical device and does not diagnose, treat, cure, or prevent any medical condition. Always consult a healthcare professional for medical advice, diagnosis, or treatment.'
const policyLink = '<a class="policy-link" href="https://pranatma.com/privacy/" rel="noreferrer">Privacy policy</a>'
const trail = (() => {
  const { characters, art, lesson, quick, standalone, modes, stage, localDay, compilePractice } =
    PranatmaFactory
  const catalogue = [...quick, ...standalone]
  const lookup = (id) => catalogue.find((item) => item.id === id)
  function describe(item) {
    if (pathChoice.quiet && item.mode === 'hum')
      return {
        ...item,
        title: 'Quiet exhale',
        prompt: 'Quiet practice is on. Let the breath leave softly, without humming.',
      }
    if (pathChoice.quiet && item.variation === 'hum' && item.day === 9)
      return { ...item, prompt: 'Let your shoulders soften with a quiet exhale.' }
    return item
  }
  const character = () => characters.find((c) => c.id === pathChoice.character)
  const blocked = () => {
    if (!session) return false
    changeTab('sanctuary')
    announce('Resume or end your current practice first.')
    return true
  }
  const image = (id) =>
    `<img alt="" src="${art(id, characters.find((c) => c.id === id)?.color || '#ffbf68')}">`
  function title(record) {
    if (
      Number.isInteger(record.day) &&
      record.day >= 1 &&
      record.day <= 21 &&
      characters.some((c) => c.id === record.character)
    )
      return 'Day ' + record.day + ' · ' + lesson(record.character, record.day).title
    return lookup(record.practice)?.title
  }
  // Rebuild from the current catalogue and comfort settings. Never run saved cues.
  function revisit(record) {
    if (originOf(record) === 'My Path' && record.day && title(record) && !record.practice)
      return () => preview({ ...lesson(record.character, record.day), replay: true })
    const item = lookup(record.practice)
    if (item && originOf(record) === 'Explore') return () => preview(item)
    if (item && originOf(record) === 'My Path') return () => preview({ ...item, weekly: true })
    const recipe = record.recipe
    if (originOf(record) !== 'Studio' || !validRhythm(recipe) || recipe.id !== record.id) return null
    return () => {
      if (blocked()) return
      changeTab('studio')
      draft = { ...recipe, pattern: [...recipe.pattern] }
      updateStudio()
    }
  }
  function jewel(c, n) {
    const tier = n >= 15 ? 2 : n >= 8 ? 1 : 0
    const stars = Array.from({ length: 21 }, (_, i) => {
      const angle = (i / 21) * 2 * Math.PI - Math.PI / 2
      const x = 180 + 159 * Math.cos(angle),
        y = 180 + 159 * Math.sin(angle)
      return `<g transform="translate(${x} ${y})" class="${i < n ? 'earned' : ''}">${i < n ? '<path d="M0-7Q1-1 6 0Q1 1 0 7Q-1 1-6 0Q-1-1 0-7"/>' : '<circle r="2.2"/>'}</g>`
    }).join('')
    return `<button id="portraitProfile" aria-label="Profile and settings" ${session ? 'disabled' : ''} class="jewel tier-${tier}" style="--stone:${c?.color || '#ffd391'}">${image(c?.id || 'ember')}<svg aria-hidden="true" viewBox="0 0 360 360">
    <circle cx="180" cy="180" r="159" class="orbit" />
    <circle cx="180" cy="180" r="159" class="orbit filled" pathLength="21" stroke-dasharray="${n} 21" transform="rotate(-90 180 180)"/>
    ${tier ? Array.from({ length: 42 }, (_, i) => `<path class="ray" transform="rotate(${(i * 360) / 42} 180 180)" d="M180 33Q${tier === 1 ? 185 : 195} ${tier === 1 ? 21 : 15} 180 ${tier === 1 ? 14 : 3}Q${tier === 1 ? 175 : 165} 15 180 33Z"/>`).join('') : ''}
    ${stars}</svg></button>`
  }
  let shownDay
  function home() {
    const c = character(),
      n = pathChoice.lessons.length,
      today = localDay(),
      done = pathChoice.advanced.includes(today)
    shownDay = today
    const day = Math.min(21, Math.max(1, n + (done ? 0 : 1)))
    const entry = c ? describe(lesson(c.id, day)) : standalone[0]
    const minutes = c ? pathChoice.minutes : 1
    const completed = n === 21
    const week = ['lights-low', 'sama-vritti', 'minute', 'long-exhale', 'anulom-vilom', 'before-speaking', 'quiet-noise']
    const weekday = new Date().getDay()
    const next = describe(lookup(week[weekday]))
    const intentions = [
      'Set aside the week. Let your eyes rest.',
      'Start with an easy, even breath.',
      'Pause between tasks. Let the breath choose its pace.',
      'Soften your jaw and give the exhale a little room.',
      'Follow one side at a time, without strain.',
      'Release the effort in your voice.',
      'Notice a sound, then return to your breath.',
    ]
    $('showMap').hidden = !c
    selectPage($('showToday'))
    const label = c
      ? completed
        ? 'Constellation · 21 of 21 · Weekly guide'
        : (done ? 'Day ' + day + ' complete' : 'Day ' + day + ' of 21') + ' · ' + stage(n)
      : 'Pranatma · Breath Studio'
    $('today').innerHTML = `<div class="path-front">
   <div class="path-image"><div class="eyebrow">${label}</div>${jewel(c, n)}
   <button id="changeDirection" class="change">${c ? c.name : 'Find my character'} ${icon('down')}</button></div>
   <div class="path-intro"><div class="strand">${c ? c.practice : 'Rediscover the art of breathing'}${c && pathChoice.anchor ? ' · ' + pathChoice.anchor : ''}</div>
    <h1>${completed ? next.title : entry.title}</h1>
    <p>${completed ? intentions[weekday] + ' A new practice tomorrow.' : done ? 'You’ve practised today. Repeat this session whenever you like.' : entry.prompt}</p>
    <div class="begin-row">${session ? '<button class="primary wide" id="returnSession">Return to practice</button>' : completed ? '<button class="primary wide" id="continueWeek">Begin · ' + next.minutes + ' min</button>' : `<button class="primary wide" id="planDay">${icon('play')}${done ? 'Practise again' : 'Begin'} · ${minutes} min</button>`}
    ${c && !session ? '<button id="schedule" class="round" aria-label="Time and daily ritual" title="Time and daily ritual">' + icon('clock') + '</button>' : ''}</div>
    <div class="path-links">${completed && !session ? '<button id="repeatPath">Repeat the path</button>' : '<button id="breatheHere">Breathe now</button>'}<button id="allPractices">Explore all practices</button></div>
   </div></div>`
    $('portraitProfile').onclick = () => $('identity').click()
    if ($('continueWeek')) $('continueWeek').onclick = () => preview({ ...next, weekly: true })
    if ($('breatheHere')) $('breatheHere').onclick = () => {
      if (!blocked()) start(null, true)
    }
    $('allPractices').onclick = () => changeTab('explore')
    $('changeDirection').onclick = () => {
      if (!blocked()) c ? journey.pick() : journey.open()
    }
    if ($('returnSession')) $('returnSession').onclick = () => changeTab('sanctuary')
    if ($('schedule')) $('schedule').onclick = preferences
    if ($('planDay')) $('planDay').onclick = () => preview(entry)
    if ($('repeatPath'))
      $('repeatPath').onclick = () => {
        $('details').innerHTML =
          '<p>Your practice history and active days will stay here. The constellation starts again with day one.</p><button class="primary wide" id="confirmRepeat">Start a new path</button>'
        modal('details', 'Repeat the path?')
        $('confirmRepeat').onclick = () => {
          storePath(PranatmaFactory.repeatPath(pathChoice))
          sheet.close()
          home()
        }
      }
    const dates = Array.from({ length: 7 }, (_, i) => {
      const d = new Date()
      d.setDate(d.getDate() - 6 + i)
      const active = pathChoice.active.includes(localDay(d))
      return `<span class="${active ? 'visited' : ''}" aria-label="${d.toLocaleDateString()} ${active ? 'practised' : 'open'}">${d.toLocaleDateString(undefined, { weekday: 'short' })}<b>${active ? '✦' : d.getDate()}</b></span>`
    })
    $('weekLog').innerHTML =
      `<h2>Last seven days</h2><div class="week">${dates.join('')}</div><p>${pathChoice.active.length} practice day${pathChoice.active.length === 1 ? '' : 's'} · Take time off whenever you need.</p>`
    $('calendar').innerHTML = `${
      c
        ? `<h1>Your 21 practices</h1><p>${n} complete · ${c.name}</p>${[0, 1, 2]
            .map(
              (w) =>
                `<details name="weeks" class="chapter" ${Math.floor((day - 1) / 7) === w ? 'open' : ''}><summary>${['Spark', 'Flame', 'Radiant'][w]} · ${pathChoice.quiet && c.id === 'sentinel' && w === 1 ? 'Listen gently' : c.weeks[w]}</summary>${Array.from(
                  { length: 7 },
                  (_, i) => {
                    const j = i + 7 * w + 1
                    return `<button data-day="${j}"><span>${j}. ${lesson(c.id, j).title}</span>${j <= n ? '✦' : icon('arrow')}</button>`
                  },
                ).join('')}</details>`,
            )
            .join('')}`
        : ''
    }`
    for (const chapter of $('calendar').querySelectorAll('.chapter')) {
      chapter.ontoggle = () => {
        if (chapter.open)
          for (const sibling of $('calendar').querySelectorAll('.chapter[open]'))
            if (sibling !== chapter) sibling.open = false
      }
    }
    for (const b of $('calendar').querySelectorAll('[data-day]'))
      b.onclick = () => {
        const i = Number(b.dataset.day),
          item = describe(lesson(c.id, i))
        if (i === day && !completed) return preview(item)
        $('details').innerHTML =
          `<p>${item.prompt}</p><p class="note">Day ${i} · ${i <= n ? 'Completed' : 'Coming up'}. You can use every technique in Explore.</p><button id="fromMap" class="primary wide">Explore all practices</button>`
        modal('details', item.title)
        $('fromMap').onclick = () => {
          sheet.close()
          changeTab('explore')
        }
      }
  }
  function preferences() {
    $('details').innerHTML =
      `<p>How much time would you like for your daily practice?</p><div class="options" id="ritualTime">${[1, 5, 12, 20].map((m) => `<button class="chip" aria-pressed="${pathChoice.minutes === m}" data-time="${m}">${m} min</button>`).join('')}</div>
  <p>Choose a time to return. No notifications.</p><div class="options" id="ritual">${['Morning', 'Evening', 'Anytime'].map((k) => `<button class="chip" data-anchor="${k}" aria-pressed="${(pathChoice.anchor || 'anytime') === k.toLowerCase()}">${k}</button>`).join('')}</div>
  <button id="saveRitual" class="primary wide">Save ritual</button>`
    modal('details', 'Daily ritual')
    for (const el of $('details').querySelectorAll('.chip'))
      el.onclick = () => {
        for (const b of el.parentElement.children) b.setAttribute('aria-pressed', b === el)
      }
    $('saveRitual').onclick = () => {
      storePath({
        minutes: Number($('ritualTime').querySelector('[aria-pressed=true]').dataset.time),
        anchor: $('ritual').querySelector('[aria-pressed=true]').dataset.anchor.toLowerCase(),
      })
      sheet.close()
      home()
    }
  }
  function explore(group = 'moments') {
    const row = (item) =>
      `<button class="library-item" data-entry="${item.id}">${image(item.symbol)}<span>${item.title}<small>${item.id === 'bhramari' && pathChoice.quiet ? 'Quiet exhale' : item.prompt.split('.')[0]}</small></span><span class="duration">${item.minutes} min</span>${icon('arrow')}</button>`
    $('explore').innerHTML =
      `<div class="content library"><div class="lib-title"><div><div class="strand">Choose for this moment</div><h1>Explore</h1></div><button id="tuneNow" class="chip">${icon('tune')}Rhythm</button></div>
   <div class="segments" id="libraryPages" role="group" aria-label="Practice groups">
<button id="showMoments" data-page="moments">Quick breaks</button>
<button id="showTechniques" data-page="techniques">Techniques</button></div>
<div id="moments"><button id="minuteCard" data-entry="minute"><span><strong>One quiet minute</strong><small>At your own pace</small><span class="start-link">${icon('play')} Breathe now</span></span>${image('ember')}</button>
   ${quick.map(row).join('')}</div><div id="techniques" hidden>${standalone.slice(1).map(row).join('')}</div>
   <div class="path-links"><button id="guides">Practice guide</button><button id="readPrivacy">Privacy &amp; safety</button></div>
   </div>`
    for (const el of $('explore').querySelectorAll('[data-entry]'))
      el.onclick = () => preview(lookup(el.dataset.entry))
    selectPage(group === 'techniques' ? $('showTechniques') : $('showMoments'))
    $('tuneNow').onclick = () => {
      if (!blocked()) changeTab('studio')
    }
    $('guides').onclick = () => changeTab('guidePage')
    $('readPrivacy').onclick = privacy
  }
  function preferencesFor(item) {
    return {
      minutes: item.day ? pathChoice.minutes : item.minutes,
      paced: pathChoice.paced,
      quiet: pathChoice.quiet,
      variation: false,
      extra: false,
      skipOpening: false,
    }
  }
  function preview(item) {
    if (blocked() || !item) return
    item = describe(item)
    const options = preferencesFor(item)
    const check = (id, label) =>
      `<label class="row"><span>${label}</span><input type="checkbox" id="${id}"></label>`
    const variant = item.variation
    const choice =
      variant && !(options.quiet && variant === 'hum') && !(item.silent && variant === 'hum')
    const variationText =
      variant === 'sides'
        ? 'Alternate sides · Skip if blocked'
        : variant === 'hum'
          ? 'Add a soft hum · Skip with a nose or ear infection'
          : modes[variant]
    $('details').innerHTML = `<p class="intent">${item.prompt}</p>
   ${item.replay ? '<p class="note">Replay · This counts as practice and leaves your next lesson in place.</p>' : ''}
   ${item.day ? `<div class="options">${[1, 5, 12, 20].map((n) => `<button id="minute${n}" data-minutes="${n}" class="chip">${n} min</button>`).join('')}</div>` : ''}
   <div id="outline" aria-live="polite"></div>
   ${!options.paced && (choice || item.mode !== 'natural') && !(options.quiet && item.mode === 'hum') ? check('useCounts', 'Try counts for this session') : ''}
   ${choice ? check('variation', variationText) : ''}
   ${options.paced && (item.mode !== 'natural' || choice) && !(options.quiet && item.mode === 'hum') ? check('noCounts', 'Use my own pace') : ''}
   <details class="tweaks"><summary>More options</summary>${check('extra', 'Include more short sets with rests')}${check('skipOpening', 'Skip settling in')}
   </details>
   <p class="note">Sit somewhere safe. Stop if dizzy, breathless or uncomfortable. Return to ordinary breathing.</p>
   <button id="beginPlan" class="primary wide"></button><details><summary>Practice precautions</summary><p class="note">${caution}</p></details>`
    function update() {
      const built = compilePractice(item, options)
      for (const b of $('details').querySelectorAll('[data-minutes]'))
        b.setAttribute('aria-pressed', options.minutes === Number(b.dataset.minutes))
      $('extra').parentElement.hidden = options.minutes < 12 || built.mode === 'natural'
      if ($('variation')) $('variation').disabled = !options.paced
      const lines = []
      if (built.opening) lines.push('Settle · ' + clock(built.opening))
      if (built.guided)
        lines.push(
          modes[built.mode] +
            ' · ' +
            clock(built.guided) +
            (built.sets > 1 ? ' in ' + built.sets + ' sets' : ''),
        )
      lines.push('Natural breathing · ' + clock(built.duration - built.guided - built.opening))
      const tip =
        built.mode === 'sides' ? standalone[2].prompt : built.mode === 'hum' ? standalone[3].prompt : ''
      $('outline').innerHTML =
        lines.map((line) => '<div>' + line + '</div>').join('') +
        (tip && (item.day || item.variation) ? '<p>' + tip + '</p>' : '')
      content('beginPlan', 'Begin · ' + clock(built.duration))
    }
    for (const b of $('details').querySelectorAll('[data-minutes]'))
      b.onclick = () => {
        options.minutes = Number(b.dataset.minutes)
        update()
      }
    for (const el of $('details').querySelectorAll('input'))
      el.onchange = () => {
        if (el.id === 'useCounts') options.paced = el.checked
        else if (el.id === 'noCounts') options.paced = !el.checked
        else options[el.id] = el.checked
        update()
      }
    update()
    modal('details', item.title)
    $('beginPlan').onclick = () => {
      sheet.close()
      if (session) return
      changeTab('sanctuary')
      plan = compilePractice(item, options)
      start(null, false, item)
      $('toggle').focus()
      if (plan.dim) $('night').click()
    }
  }
  function finish(entry, prior, seconds) {
    const n = pathChoice.lessons.length
    const report = n === 21 && prior === 20
      ? 'Day 21 complete. Open Today for a new seven-day rotation. Your lessons and notes stay in History.'
      : entry.replay
      ? 'Replay complete. Your next lesson is still waiting.'
      : entry.day
        ? n > prior
          ? 'Day ' + n + ' complete · ' + stage(n)
          : 'Your path is already up to date today.'
        : 'A moment for yourself.'
    changeTab(entry.day || entry.weekly ? 'practice' : 'explore')
    $('details').innerHTML =
      `<p>${report}</p><p class="note">${entry.title} · ${clock(seconds)}</p><button id="done" class="primary wide">Done</button>`
    offerShare($('details'))
    modal('details', 'Practice complete')
    $('done').onclick = () => sheet.close()
  }
  // The postcard takes no session or progress data. Only these fixed words leave the preview.
  const invitation =
    'Take a quiet minute with me. Sit somewhere safe, let your shoulders soften and breathe at your own pace. Stop if uncomfortable. — Pranatma · Breath Studio'
  async function postcard() {
    const ember = new Image()
    ember.src = art('ember', '#ffbf68')
    await Promise.all([ember.decode(), document.fonts.ready])
    const paper = document.createElement('canvas')
    paper.width = 1080
    paper.height = 1920
    const ctx = paper.getContext('2d')
    const sky = ctx.createLinearGradient(0, 0, 0, 1920)
    for (const [y, tone] of [
      [0, '#080f1b'],
      [0.43, '#1f2a40'],
      [0.68, '#985d43'],
      [1, '#081326'],
    ])
      sky.addColorStop(y, tone)
    ctx.fillStyle = sky
    ctx.fillRect(0, 0, 1080, 1920)
    for (let i = 1; i <= 220; i++) {
      ctx.fillStyle = i % 4 ? '#ffdda180' : '#fff1d9'
      ctx.beginPath()
      ctx.arc((i * 787) % 1080, (i * i * 19) % 1180, (i % 3) + 0.5, 0, Math.PI * 2)
      ctx.fill()
    }
    for (const [index, color] of ['#462f37', '#302736', '#1a1f33', '#0a1424'].entries()) {
      ctx.beginPath()
      ctx.moveTo(0, 1920)
      for (let x = 0; x <= 1080; x += 9) {
        const ridge =
          140 * Math.sin(x / 345) +
          28 * Math.sin(x / 80 + index * 4) +
          16 * Math.cos(x / 29 - index) +
          6 * Math.sin(x / 6)
        ctx.lineTo(x, 986 + index * 71 + ridge)
      }
      ctx.lineTo(1080, 1920)
      ctx.fillStyle = color
      ctx.fill()
    }
    ctx.drawImage(ember, 84, 215, 912, 912)
    ctx.textAlign = 'center'
    function line(value, y, font, color = '#fff3dd') {
      ctx.font = font
      ctx.fillStyle = color
      ctx.fillText(value, 540, y, 980)
    }
    line('Pranatma', 154, '500 86px Lora')
    line('B R E A T H   S T U D I O', 220, '500 31px DM', '#ffd18d')
    line('Take a quiet', 1395, '500 104px Lora')
    line('minute with me', 1516, '500 104px Lora')
    line('Sit somewhere safe. Soften your shoulders.', 1660, '42px DM')
    line('Breathe at your own pace.', 1720, '42px DM')
    line('Stop if uncomfortable.', 1810, '35px DM', '#ffd18d')
    return paper.toDataURL('image/png')
  }
  function offerShare(container) {
    feedback(container)
    const b = document.createElement('button')
    b.id = 'previewInvite'
    b.className = 'chip wide'
    b.textContent = 'Preview an invitation'
    b.onclick = share
    container.append(b)
  }
  async function share() {
    $('details').innerHTML =
      `<p class="note">Only the words or artwork you choose will be shared. Your practice stays private.</p>
   <img id="postcard" alt="An amber ember rises over layered hills" hidden>
   <textarea id="inviteText" rows="5" aria-label="Invitation" readonly>${invitation}</textarea>
   <button class="primary wide" id="copyInvite">Copy invitation</button>
   <button class="chip wide" id="sendText" hidden>Share text</button>
   <a class="chip wide" id="saveArt" download="Pranatma.png" hidden>Save artwork</a>
   <p class="note" role="status" id="shareStatus"></p>`
    modal('details', 'Invite a friend')
    const card = $('postcard'),
      note = $('shareStatus'),
      field = $('inviteText')
    $('copyInvite').onclick = async () => {
      try {
        await navigator.clipboard.writeText(invitation)
        note.textContent = 'Invitation copied.'
      } catch {
        field.focus()
        field.select()
        note.textContent = document.execCommand?.('copy')
          ? 'Invitation copied.'
          : 'Select and copy the invitation above.'
      }
    }
    if (navigator.share) {
      $('sendText').hidden = false
      $('sendText').onclick = async () => {
        try {
          await navigator.share({ text: invitation })
        } catch (e) {
          if (e.name !== 'AbortError') note.textContent = 'Please copy the invitation instead.'
        }
      }
    }
    try {
      const src = await postcard()
      if (!card.isConnected) return
      card.src = src
      card.hidden = false
      if (!window.Android) {
        $('saveArt').href = src
        $('saveArt').hidden = false
      }
    } catch {
      note.textContent = 'Artwork unavailable. You can still copy the invitation.'
    }
  }
  function privacy() {
    $('details').innerHTML =
      '<p>Your practice is private to this installation. No account, analytics or cloud sync.</p><details><summary>What stays here</summary><p>Your character, comfort settings, rhythm and practice dates stay in local storage. Each completion can include its source, technique, time, duration, planned rhythm, optional feeling and private reflection. Quiz answers and timed exhale samples are discarded. No camera or microphone is used.</p></details><details><summary>Retention and deletion</summary><p>History has no automatic expiry. Anyone with access to this unlocked profile can read it. Storage limits, clearing browser data or uninstalling can cause loss. Settings → Reset local data erases this installation’s records. There is no server backup.</p></details><details><summary>Sharing and connections</summary><p>Reminders run locally at the times you choose. Android may request notification permission. Reset turns reminders off. The player blocks network loads. Web hosts may log requests and IP addresses. Invitations never include your answers, history or feelings. Exported copies may remain with other apps after reset.</p></details><h2>Practice safely</h2><p>' + wellnessNotice + ' Characters are creative prompts.</p><p>' +
      caution +
      '</p><h2>Contact</h2><p>kognitivlabs@gmail.com</p>' + policyLink
    modal('details', 'Privacy & safety')
  }
  function init() {
    function refreshToday() {
      if (
        !document.hidden &&
        tab === 'practice' &&
        !session &&
        !sheet.open &&
        !$('discovery').open &&
        shownDay !== localDay()
      ) {
        const current = $('pathPages').querySelector('[aria-pressed=true]')
        home()
        if (current && !current.hidden) selectPage(current)
      }
    }
    document.addEventListener('visibilitychange', refreshToday)
    window.addEventListener('focus', refreshToday)
    sheet.addEventListener('close', refreshToday)
    $('comfort').insertAdjacentHTML('beforeend', '<p class="note">' + wellnessNotice + '</p>' + policyLink)
    $('privacy').onclick = privacy
    $('letGo').onclick = () => {
      if (!session?.entry) return
      session.own = true
      silence()
      updateControls()
      render()
    }
    function route() {
      if (session || sheet.open) return
      const item = location.hash.startsWith('#practice=') ? lookup(location.hash.slice(10)) : null
      if ($('discovery').open) {
        if (!item && !['#path', '#studio', '#explore'].includes(location.hash)) return
        journey.reset()
      }
      if (location.hash === '#explore' || (location.hash.startsWith('#practice=') && item)) {
        changeTab('explore')
        if (item) {
          selectPage(standalone.slice(1).includes(item) ? $('showTechniques') : $('showMoments'))
          preview(item)
        }
      } else if (location.hash === '#path' || (!location.hash && pathChoice.character))
        changeTab('practice')
      else if (location.hash === '#studio') changeTab('sanctuary')
    }
    route()
    window.addEventListener('hashchange', route)
  }
  function openBreak(id) {
    changeTab('explore')
    preview(lookup(id))
  }
  return { init, home, explore, openBreak, title, revisit, finish, offerShare }
})()
