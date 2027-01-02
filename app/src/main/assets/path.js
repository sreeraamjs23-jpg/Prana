'use strict'
const wellnessNotice = 'This app is not a medical device and does not diagnose, treat, cure, or prevent any medical condition. Always consult a healthcare professional for medical advice, diagnosis, or treatment.'
const policyLink = '<a class="policy-link" href="https://pranatma.com/privacy/" rel="noreferrer">Privacy policy</a>'
const trail = (() => {
  const { characters, art, lesson, quick, standalone, modes, stage, localDay, compilePractice, timing, usualPace, videoFor, handVideos, rhythmIn, grown, cycleOf, restDays, REST_MAX, paths, pathOf, doneOn, openTo, FREE_DAYS } =
    PranatmaFactory
  const catalogue = [...quick, ...standalone]
  const lookup = (id) => catalogue.find((item) => item.id === id)
  function describe(item) {
    if (pathChoice.quiet && item.mode === 'sound')
      return { ...item, prompt: 'Quiet practice is on. Let each breath leave softly, and only imagine the sound.' }
    if (pathChoice.quiet && item.mode === 'hum')
      return {
        ...item,
        title: 'Quiet exhale',
        prompt: 'Quiet practice is on. Let the breath leave softly, without humming.',
      }
    if (pathChoice.quiet && item.variation === 'hum' && item.day === 9)
      return { ...item, prompt: 'Let each breath out be long, slow and silent.' }
    return item
  }
  const character = () => characters.find((c) => c.id === pathChoice.character)
  const blocked = () => {
    if (!session) return false
    changeTab('sanctuary')
    announce('Resume or end your current practice first.')
    return true
  }
  // A quiet host for four moments: coming back, an empty shelf, a finished practice and the cup. Never while someone breathes.
  const host = (line) => `<div class="host"><img src="guru.webp" width="64" height="64" alt=""><p>${line}</p></div>`
  const thanks = () => host(['You made a little room for yourself.', 'Take a moment before you move on.', 'Thank you for sitting with yourself today.'][historyLog.length % 3])
  // Three days or more since the last practice. A pause someone planned is not an absence.
  const returning = (date) => {
    const recent = historyLog[0] ? localDay(new Date(historyLog[0].time)) : ''
    const last = [pathChoice.active[pathChoice.active.length - 1] || '', recent].sort().pop()
    return last && last < date && (Date.parse(date) - Date.parse(last)) / 864e5 >= 3
  }
  const voiced = (mode) => mode === 'hum' || mode === 'sound'
  const image = (id) =>
    `<img alt="" src="${art(id, characters.find((c) => c.id === id)?.color || '#ffbf68')}">`
  function title(record) {
    if (
      Number.isInteger(record.day) &&
      record.day >= 1 &&
      record.day <= 21 &&
      characters.some((c) => c.id === record.character)
    )
      return (pathOf(record.path) ? pathOf(record.path).name + ' · ' : '') + 'Day ' + record.day + ' · ' + lessonAt(record.character, record.day, record.path || 'first').title
    return lookup(record.practice)?.title
  }
  // Rebuild from the current catalogue and comfort settings. Never run saved cues.
  function revisit(record) {
    if (originOf(record) === 'My Path' && record.day && title(record) && !record.practice)
      return () => preview({ ...lessonAt(record.character, record.day, record.path || 'first'), replay: true })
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
  // The rhythm of this cycle, or the first one when a person has gone back to it.
  const dayNow = () => Math.min(21, Math.max(1, pathChoice.lessons.length + (pathChoice.lessons.includes(localDay()) ? 0 : 1)))
  const today = (c) => cycleOf(pathChoice) === 1 ? grown(c, pathChoice.start, dayNow()) : (settings.gentle ? c : rhythmIn(c, cycleOf(pathChoice))).counts
  const lessonFor = (id, day) => lessonAt(id, day)
  const wayName = (id) => pathOf(id)?.name || 'First path'
  // Someone may open any path, any day. Only the later days of the added ones ask to be unlocked.
  const shut = (item) => !!item.path && !item.replay && !openTo(item.path, item.day, shop.owned)
  // The hour picks a practice, so nobody has to. None of these has a hold.
  function hourly() {
    const hour = new Date().getHours()
    const [id, name] = hour < 5 || hour >= 20 ? ['lights-low', 'Wind down'] : hour < 12 ? ['sama-vritti', 'Morning breath'] : hour < 17 ? ['three-oclock', 'Midday reset'] : ['long-exhale', 'Wind down']
    return { item: describe(lookup(id)), name }
  }
  // A kind close for a session that stops early. Nothing is taken away.
  function settle(lesson, seconds) {
    const kept = seconds ? 'Saved · ' + clock(Math.floor(seconds)) + '. ' : ''
    announce(lesson ? (kept || 'Rest here. ') + 'Your place is kept.' : (kept || 'Enough for now. ') + 'Come back whenever you like.')
    if (lesson) document.querySelector('.jewel')?.classList.add('resting')
  }
  function jewel(c, n, done) {
    const tier = n >= 15 ? 2 : n >= 8 ? 1 : 0
    const stars = Array.from({ length: 21 }, (_, i) => {
      const angle = (i / 21) * 2 * Math.PI - Math.PI / 2
      const x = 180 + 159 * Math.cos(angle),
        y = 180 + 159 * Math.sin(angle)
      return `<g transform="translate(${x} ${y})" class="${i < n ? i === n-1 ? 'earned latest' : 'earned' : ''}">${i < n ? '<path d="M0-7Q1-1 6 0Q1 1 0 7Q-1 1-6 0Q-1-1 0-7"/>' : '<circle r="2.2"/>'}${i === (done ? n - 1 : n) ? '<circle r="9" class="closing" pathLength="100"/>' : ''}</g>`
    }).join('')
    return `<button id="portraitProfile" aria-label="Profile and settings" ${session ? 'disabled' : ''} class="jewel tier-${tier} ${done ? 'closed' : ''}" style="--stone:${c?.color || '#ffd391'}">${image(c?.id || 'ember')}<svg aria-hidden="true" viewBox="0 0 360 360">
    <circle cx="180" cy="180" r="159" class="orbit" />
    <circle cx="180" cy="180" r="159" class="orbit filled" pathLength="21" stroke-dasharray="${n} 21" transform="rotate(-90 180 180)"/>
    ${tier ? Array.from({ length: 42 }, (_, i) => `<path class="ray" transform="rotate(${(i * 360) / 42} 180 180)" d="M180 33Q${tier === 1 ? 185 : 195} ${tier === 1 ? 21 : 15} 180 ${tier === 1 ? 14 : 3}Q${tier === 1 ? 175 : 165} 15 180 33Z"/>`).join('') : ''}
    ${Array.from({ length: Math.min(3, pathChoice.completed.length) }, (_, i) => `<circle cx="180" cy="180" r="${166 + i * 4}" class="orbit cycle"/>`).join('')}
    ${stars}</svg></button>`
  }
  function longer(c, cycle) {
    const [before, after] = [cycle, cycle + 1].map((n) => rhythmIn(c, n).counts.join(' · '))
    return before === after
      ? `You keep the rhythm you’ve grown into, ${after}. Nothing gets harder from here.`
      : `Each breath grows a little longer, from ${before} to ${after}. There are still no holds. Your first rhythm stays one tap away.`
  }
  const weekDays = (w) => Array.from({ length: 7 }, (_, i) => i + 7 * w + 1)
  const shieldOf = (d, n, day, done) => `<img alt="" class="${d <= n ? 'won' : d === day && !done ? 'next' : ''}" src="${d <= n ? shelf.art(d, shelf.crown(d)) : shelf.art(d, 0, true)}">`
  let shownDay, shownHour
  function home() {
    const c = character(),
      n = pathChoice.lessons.length,
      date = localDay(),
      done = pathChoice.lessons.includes(date),
      cycle = cycleOf(pathChoice),
      resting = c && restDays(pathChoice, date)
    shownDay = date
    const day = Math.min(21, Math.max(1, n + (done ? 0 : 1)))
    const entry = c ? describe(lessonFor(c.id, day)) : hourly().item
    const minutes = c ? pathChoice.minutes : preferencesFor(entry).minutes
    const completed = n === 21
    const locked = !completed && !done && shut(entry)
    if (locked) shop.look()
    const weekday = new Date().getDay()
    const next = weekly()
    const intentions = [
      'Set the week down. Rest your eyes.',
      'Start the week with one easy breath.',
      'Leave a little space between two tasks.',
      'Halfway there. Let one long breath go.',
      'One side, then the other. No hurry.',
      'Let your voice rest a little today.',
      'Listen to the world, then to yourself.',
    ]
    $('showMap').hidden = !c
    selectPage($('showToday'))
    const back = resting && new Date(pathChoice.rest + 'T12:00:00').toLocaleDateString(undefined, { day: 'numeric', month: 'long' })
    const added = pathOf(pathChoice.path)
    const label = c
      ? resting
        ? 'Resting until ' + back
        : completed
        ? (added ? added.name : 'Constellation') + ' · 21 of 21'
        : (added ? added.name + ' · ' : '') + (cycle > 1 ? 'Cycle ' + cycle + ' · ' : '') + (done ? 'Day ' + day + ' complete' : 'Day ' + day + ' of 21')
      : 'Find my character'
    const shown = completed ? next : entry
    const pace = c && !completed && !resting && pathChoice.paced ? (added ? timed(entry) : today(c).join(' · ')) : ''
    const line = resting ? 'Your path, shields and place are safe. Come back early whenever you like.'
      : completed ? intentions[weekday] + ' A new practice tomorrow.'
      : done ? 'You’ve practised today. Repeat it whenever you like.'
      : c ? entry.prompt : entry.prompt.split('. ')[0] + '.'
    const hour = new Date().getHours()
    shownHour = hour
    const post = weekday === 0 && !session && sundayLetter()
    const habit = !session && usual(historyLog.filter((r) => lookup(r.practice)), new Date())
    const last = historyLog[0]
    // Reminders wait until someone has practised once and knows what they are for.
    const extra = session ? '' : window.Android?.routine && last && !read('introduced', false) ? '<button id="remind">Add a reminder</button>' : post && read('letterRead', '') !== post.key ? '<button id="letterLink">Sunday letter</button>'
      : done && last && localDay(new Date(last.time)) === date ? '<button id="shareToday">Share</button>' : ''
    const greeting = !resting && !session && returning(date) ? host('Welcome back. One quiet breath is enough.') : ''
    // The same order as My Rhythm: title, guide, facts, then one gold button between two quiet ones.
    $('today').innerHTML = `<div class="path-front">
   <div class="heading"><h1>${shown.title}</h1>
    <button id="changeDirection" class="change"><span>${label}${c && !added && !resting && !completed ? ' · ' + c.name : ''}</span>${icon('down')}</button></div>
   <div class="path-image">${jewel(c, n, done)}</div>
   ${c ? `<button id="weekShields" aria-label="Your 21 days. ${n} of 21 complete">${weekDays(Math.floor((day - 1) / 7)).map((d) => shieldOf(d, n, day, done)).join('')}</button>` : ''}
   <div class="path-lower">
    ${greeting || `<p>${line}</p>`}
    <div class="facts">${pace ? `<span>${icon('wind')}<b class="ratio">${pace}</b></span><i></i>` : ''}<span>${icon('clock')}${completed ? shown.minutes : minutes} min</span></div>
    <div class="controls">${session ? '<button class="primary" id="returnSession">Return to practice</button>' : `${c ? `<button class="round" id="schedule" aria-label="Time and ritual" title="Time and ritual">${icon('clock')}</button>` : ''}<button class="primary begin" id="${completed ? 'continueWeek' : 'planDay'}">${icon('play')}${locked ? 'Continue path' : done && !completed ? 'Practise again' : 'Begin practice'}</button><button class="round" id="planOptions" aria-label="Change length and options" title="Change length and options">${icon('tune')}</button>`}</div>
    <div class="path-links">${completed && !session ? '<button id="nextPath">Choose your next path</button>' : resting && !session ? '<button id="endRest">I’m back</button>' : habit ? `<button id="usual">Your ${hourName(habit.hour)} breath</button>` : `<button id="breatheHere">${hourly().name}</button>`}<button id="allPractices">Techniques</button>${extra}</div>
   </div></div>`
    if (!session) {
      const strip = document.createElement('div')
      strip.className = 'strip'
      strip.id = 'favourites'
      strip.setAttribute('role', 'group')
      strip.setAttribute('aria-label', 'Favourite rhythms')
      savedStrip(strip, savedRhythms.filter((r) => r.pinned))
      if (!strip.hidden) $('today').querySelector('.path-links').before(strip)
    }
    $('portraitProfile').onclick = () => $('identity').click()
    if ($('continueWeek')) $('continueWeek').onclick = () => beginUsual(next)
    if ($('planOptions')) $('planOptions').onclick = () => preview(completed ? next : entry)
    if ($('endRest')) $('endRest').onclick = () => {
      storePath({ rest: null })
      home()
    }
    if ($('breatheHere')) {
      const { item } = hourly()
      $('breatheHere').setAttribute('aria-label', $('breatheHere').textContent + '. Begin ' + item.title)
      $('breatheHere').onclick = () => beginUsual(item)
    }
    if ($('remind')) $('remind').onclick = () => setupDaily(home)
    if ($('usual')) {
      const item = describe(lookup(habit.practice))
      $('usual').setAttribute('aria-label', $('usual').textContent + '. Begin ' + item.title)
      $('usual').onclick = () => beginUsual(item)
    }
    if ($('letterLink')) $('letterLink').onclick = openLetter
    if ($('shareToday')) shareOn($('shareToday'), () => cards.session(last))
    $('allPractices').onclick = () => {
      changeTab('explore')
      selectPage($('showTechniques'))
    }
    $('changeDirection').onclick = () => {
      if (!blocked()) c ? journey.pick() : journey.open()
    }
    if ($('returnSession')) $('returnSession').onclick = () => changeTab('sanctuary')
    if ($('schedule')) $('schedule').onclick = preferences
    if ($('weekShields')) $('weekShields').onclick = () => selectPage($('showMap'))
    if ($('planDay')) $('planDay').onclick = () => beginUsual(entry)
    if ($('nextPath')) $('nextPath').onclick = choosePath
    // All 21 days at once. A shield stands for each one, and a tap gives its name.
    $('calendar').innerHTML = `${c ? `<h1>${added?.title || 'Your 21 practices'}</h1><p>${cycle > 1 ? 'Cycle ' + cycle + ' · ' : ''}${n} complete · ${added ? added.name : c.name}</p>${[0, 1, 2]
      .map((w) => `<div class="week"><h2>${['Spark', 'Flame', 'Radiant'][w]}<span>${added ? added.weeks[w] : pathChoice.quiet && c.id === 'sentinel' && w === 1 ? 'Listen gently' : c.weeks[w]}</span></h2><div class="week-days">${weekDays(w)
        .map((d) => `<button data-day="${d}" ${d === day && !done ? 'aria-current="step"' : ''} aria-label="Day ${d} · ${lessonFor(c.id, d).title}${d <= n ? ' · Complete' : ''}">${shieldOf(d, n, day, done)}<small>${d}</small></button>`)
        .join('')}</div></div>`)
      .join('')}` : ''}<div class="options" id="mapLinks"></div>`
    const collection = document.createElement('button')
    collection.id = 'showShelf'
    collection.className = 'chip'
    collection.textContent = 'My shelf · ' + shelf.count() + ' / 21'
    collection.onclick = shelf.show
    $('mapLinks').append(collection)
    if (c) {
      $('mapLinks').insertAdjacentHTML('beforeend', '<button class="chip" id="allPaths">All paths</button>')
      $('allPaths').onclick = choosePath
    }
    for (const b of $('calendar').querySelectorAll('[data-day]'))
      b.onclick = () => {
        const i = Number(b.dataset.day),
          item = describe(lessonFor(c.id, i))
        if (i === day && !completed) return preview(item)
        $('details').innerHTML =
          `<div class="gems" aria-hidden="true">${shieldOf(i, n, 0)}</div><p>${item.prompt}</p><p class="note">Day ${i} · ${i <= n ? 'Completed' : 'Coming up'}. You can use every technique in Explore.</p><button id="fromMap" class="primary wide">Explore all practices</button>`
        modal('details', item.title)
        $('fromMap').onclick = () => {
          sheet.close()
          changeTab('explore')
        }
      }
  }
  const timed = (item) => { const [a, , b] = item.paces?.[0] || []; return a ? a + ' · ' + b : '' }
  // Every path at a glance: where someone is, what each one is for, and what it asks.
  function choosePath() {
    if (blocked()) return
    shop.look()
    const c = character()
    const row = (id, name, line) => {
      const n = doneOn(pathChoice, id), here = id === pathChoice.path
      const state = n === 21 ? 'Finished' : here ? 'You are here · ' + n + ' of 21' : n ? n + ' of 21 · Your place is kept' : id === 'first' || shop.owned ? '21 days' : 'First ' + FREE_DAYS + ' days free'
      return `<button class="library-item" data-way="${id}"><img alt="" src="${shelf.art(1, 0, false, id)}"><span>${name}<small>${line}</small><small class="state">${state}</small></span>${icon('arrow')}</button>`
    }
    $('details').innerHTML = `<p>Twenty-one short practices each. Change whenever you like. Your place and shields stay.</p>${row('first', c.name + ' · First path', 'The path you began with, always free.')}${paths.map((p) => row(p.id, p.name, p.line)).join('')}
    <div class="path-links"><button id="aboutLife">${shop.owned ? 'Your Plus' : 'See what Plus includes'}</button></div>`
    modal('details', 'Choose a path')
    for (const b of $('details').querySelectorAll('[data-way]')) b.onclick = () => aboutPath(b.dataset.way)
    if ($('aboutLife')) $('aboutLife').onclick = () => offer()
  }
  function aboutPath(id) {
    const c = character(), way = pathOf(id), n = doneOn(pathChoice, id), here = id === pathChoice.path
    const rounds = pathChoice.completed.filter((r) => r.path === id).length + (n === 21 ? 1 : 0)
    const weeks = way ? way.weeks : c.weeks
    $('details').innerHTML = `<div class="gems" aria-hidden="true">${[1, 9, 21].map((day) => `<img alt="" src="${shelf.art(day, 0, false, id)}">`).join('')}</div>
    <p>${way ? way.line : longer(c, rounds || 1)}</p>
    <div class="weeks">${weeks.map((w, i) => `<span><small>Week ${i + 1}</small>${w}</span>`).join('')}</div>
    <button class="primary wide begin" id="walk">${here && n < 21 ? 'Back to day ' + Math.min(21, n + 1) : n && n < 21 ? 'Continue from day ' + (n + 1) : rounds ? 'Start cycle ' + (rounds + 1) : 'Start this path'}</button>
    <p class="note">${way && !shop.owned ? `The first ${FREE_DAYS} days are free. The rest come with Plus.` : 'No breath holds. Shields you earn again gain a crown.'}</p>`
    modal('details', way ? way.title : 'Your first path')
    $('walk').onclick = () => {
      if (!here || n === 21) {
        settings.gentle = false
        save('preferences', settings)
        storePath(PranatmaFactory.choosePath(pathChoice, id, localDay()))
        showColours()
      }
      sheet.close()
      changeTab('practice')
      selectPage($('showToday'))
      home()
    }
  }
  // Plain terms, the prices Google Play gives for this country, and nothing that hurries anyone.
  function offer(why) {
    shop.look()
    const way = pathOf(why)
    const reason = way ? 'You have walked the free days of ' + way.name + '. ' : { plan: 'You have had the free sessions of your plan. ', flows: 'Your first flow is free. ', patterns: '' }[why] || ''
    const row = (id, name, line) => `<button id="${id}"><span>${name}<small>${line}</small></span>${icon('arrow')}</button>`
    $('details').innerHTML = `<div class="gems" aria-hidden="true">${paths.map((p) => `<img alt="" src="${shelf.art(21, 0, false, p.id)}">`).join('')}</div>
    <p>${reason}Plus goes deeper, when you want to. Try any part first.</p>
    <div class="menu">${row('seePlan', 'A plan for you', 'Shaped by how it feels · 3 sessions free')}${row('seeFlows', 'Flows, up to an hour', 'Yours or ready-made · One free')}${row('seePatterns', 'Your patterns', 'What leaves you calmer · First one free')}${row('seePaths', paths.map((p) => p.name).join(', '), paths.length * 21 + ' guided days · ' + FREE_DAYS + ' days of each free')}</div>
    <button class="primary wide" id="buyYear"></button><button class="chip wide" id="buyLife"></button>
    <p class="note" role="status" id="shopNote"></p><p class="note" id="shopTerms"></p>
    <ul class="terms"><li>For life includes everything here and every path we add later.</li><li>Yearly includes all of it, new additions too, while it runs.</li><li>If a yearly plan ends, your history, shields, finished days, plans and flows all stay.</li></ul>
    <p class="note">Your first path, My Rhythm, Explore, Breathe together, every sound and your history stay free.</p>
    <div class="path-links"><button id="restoreLife">Restore my purchase</button><button id="notNow">Not now</button><button id="manageYear" hidden>Manage in Google Play</button></div>`
    modal('details', 'Prāṇātma Plus')
    $('seePlan').onclick = plus.plan
    $('seeFlows').onclick = plus.flowPage
    $('seePatterns').onclick = plus.patternPage
    $('seePaths').onclick = () => character() ? choosePath() : journey.open()
    $('buyYear').onclick = () => shop.act('year')
    $('buyLife').onclick = () => shop.act('buy')
    $('manageYear').onclick = () => shop.act('manage')
    $('restoreLife').onclick = () => shop.act('restore')
    $('notNow').onclick = () => sheet.close()
    shop.draw()
  }
  // The day after the first one is where a habit begins, so it is worth asking about once.
  function tomorrow() {
    const c = character()
    $('details').innerHTML = `<div class="skyline" role="img" aria-label="1 of 21 days lit">${Array.from({ length: 21 }, (_, i) => `<i class="${i ? '' : 'lit'}"></i>`).join('')}</div>
    <h2>${lessonFor(c.id, 2).title}</h2><p>${lessonFor(c.id, 2).prompt}</p>
    <p>When does a quiet minute fit you?</p><div class="tray" id="moment" role="group" aria-label="Moment for practice">${[['tea', 'After tea'], ['desk', 'At my desk'], ['sleep', 'Before sleep']].map(([k, text]) => `<button data-anchor="${k}" aria-pressed="false">${text}</button>`).join('')}</div>
    <button class="primary wide" id="keepMoment" disabled>Meet me there</button><button class="link" id="skipMoment">I’ll come when I like</button>`
    modal('details', 'Tomorrow')
    let anchor
    $('moment').onclick = (e) => {
      if (!e.target.dataset.anchor) return
      anchor = e.target.dataset.anchor
      for (const b of $('moment').children) b.setAttribute('aria-pressed', b === e.target)
      $('keepMoment').disabled = false
    }
    $('skipMoment').onclick = () => sheet.close()
    $('keepMoment').onclick = () => {
      storePath({ anchor })
      sheet.close()
      home()
      if (window.Android?.routine) setupDaily(home, ['tea', 'desk', 'sleep'].indexOf(anchor))
      else announce('See you ' + anchorName() + '.')
    }
  }
  function preferences() {
    $('details').innerHTML =
      `<p>How much time would you like for your daily practice?</p><div class="tray" id="ritualTime" role="group" aria-label="Minutes a day">${[1, 5, 12, 20].map((m) => `<button aria-pressed="${pathChoice.minutes === m}" data-time="${m}">${m} min</button>`).join('')}</div>
  <p>When does a pause fit best?</p><div class="tray two" id="ritual" role="group" aria-label="Moment for practice">${[['tea', 'After morning tea'], ['desk', 'At my desk'], ['sleep', 'Before sleep'], ['Morning', 'Morning'], ['Evening', 'Evening'], ['Anytime', 'Anytime']].map(([k, text]) => `<button data-anchor="${k}" aria-pressed="${(pathChoice.anchor || 'anytime') === k.toLowerCase()}">${text}</button>`).join('')}</div>
  <label class="row"><span>Travel pause<small id="restDaysTime"></small></span><input type="range" id="restDays" aria-label="Travel pause in days" min="0" max="${REST_MAX}" step="1" value="${restDays(pathChoice, localDay())}"></label>
  <p class="note">Missed days never cost you anything.${window.Android?.setReturn ? ' A pause also quiets reminders.' : ''}</p>
  <button id="saveRitual" class="primary wide">Save ritual</button>`
    const backOn = () => {
      const d = new Date()
      d.setDate(d.getDate() + Number($('restDays').value))
      return d
    }
    $('restDays').oninput = () => {
      const n = Number($('restDays').value)
      content('restDaysTime', n ? n + (n === 1 ? ' day' : ' days') + ' · back on ' + backOn().toLocaleDateString(undefined, { day: 'numeric', month: 'short' }) : 'Off')
    }
    dial($('restDays'), 7)
    $('restDays').oninput()
    modal('details', 'Daily ritual')
    syncDials()
    for (const el of $('details').querySelectorAll('.tray button'))
      el.onclick = () => {
        for (const b of el.parentElement.children) b.setAttribute('aria-pressed', b === el)
      }
    $('saveRitual').onclick = () => {
      storePath({
        minutes: Number($('ritualTime').querySelector('[aria-pressed=true]').dataset.time),
        anchor: $('ritual').querySelector('[aria-pressed=true]').dataset.anchor.toLowerCase(),
        rest: Number($('restDays').value) ? localDay(backOn()) : null,
      })
      sheet.close()
      home()
    }
  }
  const mudras = {
    vishnu: ['Viṣṇu Mudrā', 'Fold the first two fingers of the right hand. The thumb closes the right nostril and the ring finger closes the left.'],
    yoni: ['Yoni Mudrā', 'Point the first fingers down and the thumbs up, tips touching. Fold the other fingers together and rest at the navel.'],
    chin: ['Chin Mudrā', 'Touch the thumb and first finger. Let the other fingers rest open, palm up on the knee.'],
    jnana: ['Jñāna Mudrā', 'Touch the thumb and first finger. Rest the wrist on the knee and let the other fingers open.'],
    kali: ['Kālī Mudrā', 'Interlace the fingers and point both first fingers up, pressed lightly together at the chest.'],
    anjali: ['Añjali Mudrā', 'Bring the palms together at the heart. Keep the touch light, as if holding a petal.'],
    hridaya: ['Hands on the heart', 'Cross both hands over your heart. Let their warmth stay there.'],
    udara: ['Heart and belly', 'Rest one hand on your heart and one on your belly. Let the lower one rise first.'],
    chakra: ['Dharmachakra Mudrā', 'Join the thumb and first finger of each hand. Let the two circles meet in front of the chest.'],
  }
  // Videos open outside the app, which never connects by itself.
  const watch = (name, id) =>
    id ? `<a class="watch" href="https://www.youtube.com/watch?v=${id}" rel="noopener noreferrer" aria-label="Watch ${name} on YouTube. Opens outside the app." title="Watch on YouTube">${icon('youtube')}</a>` : ''
  const photo = (id) => `mudra-${id}.webp`
  // The paired photo comes first. Each breath opens from the hands that go with it.
  const seat = (first) =>
    '<div class="hands" role="group" aria-label="Hand positions">' +
    Object.entries(mudras)
      .sort(([a], [b]) => Number(b === first) - Number(a === first))
      .map(([id, [name, how]]) => `<figure class="mudra"><img src="${photo(id)}" width="640" height="480" loading="lazy" decoding="async" alt="${name} shown by a person"><figcaption><strong>${name}</strong>${watch(name, handVideos[id])}<span>${how}</span></figcaption><div>${standalone.filter((item) => item.mudra === id).map((item) => `<button class="chip" data-breath="${item.id}">${item.title}</button>`).join('')}</div></figure>`)
      .join('') +
    '</div><p class="note">Sit on a chair or cushion with your hips a little higher than your knees. Hand positions are optional. Except for the nostril breaths, the pairings are our suggestion.</p>'
  const openBreath = (e) => {
    const button = e.target.closest('[data-breath]')
    if (button) preview(lookup(button.dataset.breath))
  }
  let category = 'All'
  // The break that suits the hour comes first.
  const byHour = () => {
    const hour = new Date().getHours()
    const now = hour >= 20 || hour < 5 ? 'lights-low' : hour < 12 ? '' : hour < 17 ? 'three-oclock' : 'quiet-noise'
    return [...quick].sort((a, b) => Number(b.id === now) - Number(a.id === now))
  }
  function explore(group = 'techniques') {
    const row = (item) =>
      `<button class="library-item" data-entry="${item.id}">${image(item.symbol)}<span>${item.title}<small>${item.id === 'bhramari' && pathChoice.quiet ? 'Quiet exhale' : item.prompt.split('.')[0]}</small></span>${item.tags ? '' : `<span class="duration">${item.minutes} min</span>`}${icon('arrow')}</button>`
    $('explore').innerHTML =
      `<div class="content library"><div class="lib-title"><div><div class="strand">Choose for this moment</div><h1>Explore</h1></div><button id="tuneNow" class="chip">${icon('tune')}Rhythm</button></div>
   ${gathering()}
   <div class="segments" id="libraryPages" role="group" aria-label="Practice groups">
<button id="showTechniques" data-page="techniques">Techniques</button>
<button id="showMoments" data-page="moments">Quick breaks</button></div>
<div id="moments"><button id="minuteCard" data-entry="minute"><span><strong>One quiet minute</strong><small>At your own pace</small><span class="start-link">${icon('play')} Breathe now</span></span>${image('ember')}</button>
   ${byHour().map(row).join('')}</div><div id="techniques" hidden><div class="strip" id="categories" role="group" aria-label="Technique categories">${['All', ...tags, 'Saved'].map((t) => `<button class="chip" data-category="${t}">${t}</button>`).join('')}</div>${standalone.slice(1).map(row).join('')}<div id="mySaved"></div></div>
   <div class="path-links"><button id="guides">Practice guide</button><button id="readPrivacy">Privacy &amp; safety</button></div>
   </div>`
    for (const item of favouritesFirst(savedRhythms)) {
      const b = document.createElement('button')
      b.className = 'library-item'
      b.dataset.saved = item.key
      const label = document.createElement('span')
      const detail = document.createElement('small')
      label.textContent = (item.pinned ? '✦ ' : '') + item.name
      detail.textContent = timing(item.pattern) + ' · ' + item.tag
      label.append(detail)
      b.append(label)
      b.insertAdjacentHTML('beforeend', icon('arrow'))
      b.onclick = () => manageSaved(item)
      $('mySaved').append(b)
    }
    $('mySaved').insertAdjacentHTML('beforeend', '<p class="note" id="noSaved"></p>')
    function filter() {
      for (const b of $('categories').querySelectorAll('button')) b.setAttribute('aria-pressed', b.dataset.category === category)
      for (const b of $('techniques').querySelectorAll('[data-entry]'))
        b.hidden = category !== 'All' && !lookup(b.dataset.entry).tags.includes(category)
      let shown = 0
      for (const b of $('mySaved').querySelectorAll('[data-saved]')) {
        const { tag } = savedRhythms.find((r) => r.key === b.dataset.saved)
        b.hidden = category !== 'Saved' && category !== tag
        if (!b.hidden) shown++
      }
      content('noSaved', category === 'Saved' && !shown ? 'Set your own counts in My Rhythm, then save them here.' : '')
    }
    for (const b of $('categories').querySelectorAll('button'))
      b.onclick = () => {
        category = b.dataset.category
        filter()
      }
    filter()
    for (const el of $('explore').querySelectorAll('[data-entry]'))
      el.onclick = () => preview(lookup(el.dataset.entry))
    selectPage(group === 'techniques' ? $('showTechniques') : $('showMoments'))
    const chosen = $('categories').querySelector('[aria-pressed=true]')
    $('categories').scrollLeft = chosen.offsetLeft - $('categories').offsetLeft - 60
    plus.wire()
    $('together').onclick = () => (waiting() ? lobby(waiting()) : meet())
    $('tuneNow').onclick = () => {
      if (!blocked()) changeTab('studio')
    }
    gliding($('libraryPages'))
    gliding($('categories'))
    $('guides').onclick = () => changeTab('guidePage')
    $('readPrivacy').onclick = privacy
  }
  function preferencesFor(item) {
    return {
      minutes: item.day ? pathChoice.minutes : (item.tags && settings.lengths[item.id]) || item.minutes,
      paced: pathChoice.paced,
      quiet: pathChoice.quiet,
      variation: false,
      extra: false,
      settle: settings.settle,
      closing: settings.closing,
      holdFree: settings.holdFree,
    }
  }
  function preview(item) {
    if (blocked() || !item) return
    if (shut(item)) return offer(item.path)
    item = describe(item)
    const options = preferencesFor(item)
    const check = (id, label) =>
      `<label class="row"><span>${label}</span><input type="checkbox" id="${id}"></label>`
    const slider = (id, label) =>
      `<label class="row"><span>${label}<small id="${id}Time"></small></span><input type="range" id="${id}" aria-label="${label} in seconds" min="${pauses[id][0]}" max="${pauses[id][1]}" step="1"></label>`
    const variant = item.variation
    const choice =
      variant && !(options.quiet && variant === 'hum') && !(item.silent && variant === 'hum')
    const variationText =
      variant === 'sides'
        ? 'Alternate sides · Skip if blocked'
        : variant === 'lunar' || variant === 'solar'
          ? `${variant === 'lunar' ? 'Moon' : 'Sun'} breath · ${modes[variant].split(' · ')[0]} · Skip if blocked`
        : variant === 'hum'
          ? 'Add a soft hum · Skip with a nose or ear infection'
          : modes[variant]
    options.pace = paceOf(item)
    const { start } = pathChoice
    $('details').innerHTML = `<div class="intent"><p>${item.prompt}</p>${watch(item.title, videoFor(item))}</div>
   ${item.paces?.length > 1 ? `<div class="tray" id="paces" role="group" aria-label="Counts">${item.paces.map((p, i) => `<button data-pace="${i}">${(settings.holdFree ? [p[0], p[2]] : p).filter(Boolean).join(' · ')}</button>`).join('')}</div>` : ''}
   ${item.replay ? '<p class="note">Replay · This counts as practice and leaves your next lesson in place.</p>' : ''}
   ${item.day ? `<div class="tray" id="minutes" role="group" aria-label="Minutes">${[1, 5, 12, 20].map((n) => `<button id="minute${n}" data-minutes="${n}">${n} min</button>`).join('')}</div>` : ''}
   ${item.tags ? '<label class="row" id="lengthRow"><span>Length<small id="lengthTime"></small></span><input type="range" id="length" aria-label="Length in minutes" min="1" max="30" step="1"></label>' : ''}
   <div id="outline" aria-live="polite"></div>
   ${!options.paced && (choice || item.mode !== 'natural') && !(options.quiet && voiced(item.mode)) ? check('useCounts', 'Try counts for this session') : ''}
   ${choice ? check('variation', variationText) : ''}
   ${item.deeper && options.paced && !settings.holdFree ? check('deeper', `Deeper version<small>${timing([...item.deeper])} to begin, then your usual rhythm</small>`) + '<p id="holdNote" class="note" hidden>This adds breath holds. Keep them light and let go early if you feel any strain. Skip it if you are pregnant or have a heart, blood pressure or abdominal condition.</p>' : `<p id="holdNote" class="note" hidden>This practice holds the breath. Keep every hold light and let go early if you feel any strain. Skip the holds if you are pregnant or have a heart, blood pressure or abdominal condition. Hold-free mode in Settings removes them.</p>`}
   ${options.paced && (item.mode !== 'natural' || choice) && !(options.quiet && voiced(item.mode)) ? check('noCounts', 'Use my own pace') : ''}
   <details class="tweaks"><summary>More options</summary>${check('extra', 'Include more short sets with rests')}${slider('settle', 'Settle in')}${slider('closing', 'Closing rest')}${check('bell', 'Bell at the start and end')}<label class="row">Background<select id="under"></select></label>
   </details>
   ${item.more ? `<details class="tweaks"><summary>${item.more[0]}</summary><p class="note">${item.more[1]}</p></details>` : ''}
   <details class="tweaks" id="seat"><summary>${item.mudra ? `<img src="${photo(item.mudra)}" alt="">Hands · ${mudras[item.mudra][0]}` : 'Mudra &amp; seat'}</summary>${seat(item.mudra)}</details>
   <p class="note">Sit tall and easy. Traditionally practised before a meal.</p>
   <button id="beginPlan" class="primary wide begin"></button><details class="precautions"><summary>Practice precautions ⓘ</summary><p class="note">${caution}</p></details>`
    $('seat').onclick = openBreath
    dial($('settle'), 5)
    dial($('closing'), 5)
    if ($('length')) dial($('length'), 5)
    for (const el of $('details').querySelectorAll('details')) el.ontoggle = syncDials
    function update() {
      const built = compilePractice(item, options)
      for (const b of $('details').querySelectorAll('[data-minutes]'))
        b.setAttribute('aria-pressed', options.minutes === Number(b.dataset.minutes))
      if ($('length')) {
        $('length').value = options.minutes
        content('lengthTime', options.minutes + (options.minutes === 1 ? ' minute' : ' minutes'))
      }
      if ($('paces')) $('paces').hidden = built.mode === 'natural'
      for (const b of $('details').querySelectorAll('[data-pace]'))
        b.setAttribute('aria-pressed', options.pace === Number(b.dataset.pace))
      const rest = built.phases[built.phases.length - 1]
      $('settle').closest('.row').hidden = built.mode === 'natural'
      for (const [id, usual] of [['settle', built.opening], ['closing', options.minutes >= 4 ? 10 : 5]]) {
        const seconds = options[id] ?? usual
        $(id).value = seconds
        content(id + 'Time', seconds ? seconds + ' seconds' : 'Off')
      }
      $('extra').parentElement.hidden = options.minutes < 12 || built.mode === 'natural'
      if ($('variation')) $('variation').disabled = !options.paced
      if ($('deeper')) $('deeper').disabled = !options.paced
      $('holdNote').hidden = !built.phases.some((s) => s.kind === 1 || s.kind === 3)
      const lines = []
      if (built.opening) lines.push('Settle · ' + clock(built.opening))
      if (built.guided)
        lines.push(
          built.rhythm +
            ' · ' +
            clock(built.guided) +
            (built.sets > 1 ? ' in ' + built.sets + ' sets' : ''),
        )
      if (built.mode === 'natural') lines.push('Natural breathing · ' + clock(rest.start - built.opening))
      if (built.sets > 1) lines.push(built.sets === 2 ? 'Short rest between sets' : 'Short rests between sets')
      lines.push('Closing rest · ' + clock(rest.end - rest.start))
      const tip =
        built.mode === 'sides' ? lookup('anulom-vilom').prompt : built.mode === 'lunar' ? lookup('chandra-bhedi').prompt : built.mode === 'solar' ? lookup('surya-bhedi').prompt : built.mode === 'hum' ? lookup('bhramari').prompt : ''
      $('outline').innerHTML =
        lines.map((line) => '<div>' + line + '</div>').join('') +
        (tip && (item.day || item.variation) ? '<p>' + tip + '</p>' : '')
      content('beginPlan', 'Begin · ' + clock(built.duration))
      syncDials()
    }
    for (const b of $('details').querySelectorAll('[data-minutes]'))
      b.onclick = () => {
        options.minutes = Number(b.dataset.minutes)
        update()
      }
    for (const b of $('details').querySelectorAll('[data-pace]'))
      b.onclick = () => {
        options.pace = Number(b.dataset.pace)
        if (item.day) {
          if (cycleOf(pathChoice) > 1) {
            settings.gentle = options.pace === 1
            save('preferences', settings)
          } else storePath({ start: options.pace ? null : start })
          home()
        }
        update()
      }
    if ($('length'))
      $('length').oninput = () => {
        options.minutes = settings.lengths[item.id] = Number($('length').value)
        save('preferences', settings)
        update()
      }
    for (const id of ['settle', 'closing'])
      $(id).oninput = () => {
        options[id] = settings[id] = Number($(id).value)
        save('preferences', settings)
        update()
      }
    $('bell').checked = settings.bell && !options.quiet && !item.silent
    $('bell').disabled = options.quiet || item.silent
    $('under').innerHTML = $('bed').innerHTML
    $('under').value = settings.bed
    $('under').disabled = $('bell').disabled
    $('under').onchange = () => {
      $('bed').value = $('under').value
      $('bed').oninput({ target: $('bed') })
    }
    $('bell').onchange = () => {
      settings.bell = $('bell').checked
      save('preferences', settings)
    }
    for (const el of $('details').querySelectorAll('input[type=checkbox]:not(#bell)'))
      el.onchange = () => {
        if (el.id === 'useCounts') options.paced = el.checked
        else if (el.id === 'noCounts') options.paced = !el.checked
        else options[el.id] = el.checked
        // Holds and a second technique would be too much at once.
        const other = { deeper: 'variation', variation: 'deeper' }[el.id]
        if (other && el.checked && $(other)) $(other).checked = options[other] = false
        update()
      }
    update()
    modal('details', item.title)
    $('beginPlan').onclick = () => {
      sheet.close()
      begin(item, options)
    }
  }
  const beginUsual = (item) => {
    if (blocked()) return
    if (shut(item)) return offer(item.path)
    // A technique someone meets for the first time explains itself before it starts.
    if (item.teach) return preview(item)
    begin(item, { ...preferencesFor(item), pace: paceOf(item) })
  }
  function begin(item, options, late) {
    if (session) return
    changeTab('sanctuary')
    const make = (choices) => item.steps ? PranatmaFactory.flows.compileFlow(item.steps, choices) : compilePractice(item, choices)
    plan = make(options)
    // Cutting the settling short would leave the other person behind.
    if (late === undefined) plan.restart = () => ({ ...make({ ...options, skipOpening: true }), restart: plan.restart })
    start(null, false, item, late)
    // The name of a flow goes into the history, like the name of a saved rhythm.
    if (item.steps && session) session.title = item.title
    $('toggle').focus()
    if (plan.dim) $('night').click()
  }
  const { together } = PranatmaFactory
  const at = (start) => new Date(start).toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit' })
  const spaced = (code) => code.slice(0, 3) + ' ' + code.slice(3)
  // The invite this phone is waiting for. Only the code is kept, and only until its practice is half over.
  function waiting() {
    const saved = read('meeting', null)
    const plans = typeof saved === 'string' && together.open(saved, Date.now())
    return plans && together.late(plans, Date.now()) !== null ? { ...plans, code: saved } : null
  }
  function gathering() {
    const plans = waiting()
    return `<div class="menu"><button id="together"><span>Breathe together<small>${plans ? lookup(plans.practice).title + ' · ' + at(plans.start) : 'Two phones, one breath, wherever you are'}</small></span>${icon('arrow')}</button>${plus.doors()}</div>`
  }
  function meet() {
    if (blocked()) return
    const choice = { practice: together.SHARED[0], minutes: 5, wait: 5 }
    const tray = (id, label, name, options) => `<h2>${label}</h2><div class="tray" id="${id}" role="group" aria-label="${label}">${options.map(([value, text]) => `<button data-${name}="${value}">${text}</button>`).join('')}</div>`
    $('details').innerHTML = `<p>Start the same practice at the same moment. Send an invite, or type the one you were sent.</p>
    <label class="field">I have an invite<input id="inviteCode" maxlength="9" autocomplete="off" autocapitalize="characters" spellcheck="false" placeholder="ABC 123"></label><p class="note" role="status" id="inviteStatus"></p>
    <h2>Invite someone</h2><label class="row">Practice<select id="sharedPractice">${together.SHARED.map((id) => `<option value="${id}">${lookup(id).title}</option>`).join('')}</select></label>
    ${tray('sharedMinutes', 'Length', 'minutes', [2, 5, 10, 15].map((n) => [n, n + ' min']))}
    ${tray('sharedWait', 'Begin in', 'wait', [[2, '2 min'], [5, '5 min'], [15, '15 min'], [0, 'At…']])}
    <label class="slot row" id="sharedAt" hidden><span>Time today or tomorrow</span><input type="time" id="sharedTime"></label>
    <button class="primary wide" id="makeInvite">Make the invite</button>`
    modal('details', 'Breathe together')
    const mark = () => {
      for (const name of ['minutes', 'wait'])
        for (const b of $('details').querySelectorAll(`[data-${name}]`)) b.setAttribute('aria-pressed', Number(b.dataset[name]) === choice[name])
      $('sharedAt').hidden = !!choice.wait
    }
    for (const b of $('details').querySelectorAll('[data-minutes],[data-wait]'))
      b.onclick = () => {
        const name = b.dataset.minutes ? 'minutes' : 'wait'
        choice[name] = Number(b.dataset[name])
        mark()
      }
    mark()
    $('sharedPractice').onchange = (e) => { choice.practice = e.target.value }
    $('inviteCode').oninput = () => {
      const code = together.tidy($('inviteCode').value)
      if (code.length < 6) return content('inviteStatus', '')
      const plans = together.open(code, Date.now())
      if (!plans) return content('inviteStatus', 'That code doesn’t look right. Check each letter.')
      if (together.late(plans, Date.now()) === null) return content('inviteStatus', 'That practice is already ending. Make a new invite below.')
      lobby({ ...plans, code })
    }
    $('makeInvite').onclick = () => {
      const now = Date.now()
      // Whole minutes, so the other person always has at least the time you chose.
      let start = Math.ceil(now / 60000 + choice.wait) * 60000
      if (!choice.wait) {
        const [hours, minutes] = $('sharedTime').value.split(':').map(Number)
        if (!Number.isInteger(hours) || !Number.isInteger(minutes)) return $('sharedTime').focus()
        const day = new Date(now)
        day.setHours(hours, minutes, 0, 0)
        if (day <= now) day.setDate(day.getDate() + 1)
        start = day.getTime()
      }
      const plans = { practice: choice.practice, minutes: choice.minutes, start }
      lobby({ ...plans, code: together.invite(plans) }, true)
    }
  }
  let meetingTimer
  // Everyone here has chosen to begin, so the practice starts by itself while this page is open.
  function lobby(plans, host = false) {
    const item = describe(lookup(plans.practice))
    save('meeting', plans.code)
    $('details').innerHTML = `<div class="lobby">${image(item.symbol)}<b id="untilStart" role="timer"></b><p>${item.title} · ${plans.minutes} min · ${at(plans.start)}</p></div>
    <p class="invite">Invite <b>${spaced(plans.code)}</b></p>
    <button class="${host ? 'primary' : 'chip'} wide" id="sendInvite">${host ? 'Send the invite' : 'Invite someone else'}</button><p class="note" role="status" id="inviteStatus"></p>
    <p class="note">Stay here and it begins by itself. If you leave, Explore keeps your place. Leave automatic time on in your phone’s settings, so you both breathe as one.</p>
    <details class="precautions"><summary>Practice precautions ⓘ</summary><p class="note">${caution}</p></details>
    <button class="chip wide" id="leaveMeeting">I can’t make it</button>`
    // Both phones read the light from the same clock, so it already moves as one.
    $('details').querySelector('.lobby img').style.animationDelay = -(Date.now() % 10000) + 'ms'
    $('sendInvite').onclick = async () => {
      const text = `Breathe with me at ${at(plans.start)}, my time. ${item.title}, ${plans.minutes} minutes. In Prāṇātma, open Explore, tap Breathe together and type ${spaced(plans.code)}. ${APP_SHARE_URL}`
      if (window.Android?.shareInvite) return window.Android.shareInvite(text)
      try {
        if (navigator.share) return await navigator.share({ text })
        await navigator.clipboard.writeText(text)
        content('inviteStatus', 'Invite copied.')
      } catch (e) {
        if (e.name !== 'AbortError') content('inviteStatus', 'Tell them this code: ' + spaced(plans.code))
      }
    }
    $('leaveMeeting').onclick = () => {
      save('meeting', null)
      sheet.close()
    }
    modal('details', 'Breathe together')
    const here = $('untilStart')
    const wait = () => {
      clearTimeout(meetingTimer)
      if (!sheet.open || !here.isConnected || session) return
      const left = plans.start - Date.now()
      if (left > 0) {
        content('untilStart', clock(left / 1000))
        meetingTimer = setTimeout(wait, left % 1000 || 1000)
        return
      }
      // A phone in a pocket stays quiet. It joins in when someone looks at it again.
      if (document.hidden) return
      const gone = together.late(plans, Date.now())
      save('meeting', null)
      sheet.close()
      if (gone === null) return announce('That practice has ended. Send a new invite anytime.')
      begin(item, { minutes: plans.minutes, pace: 0, paced: pathChoice.paced, quiet: pathChoice.quiet, settle: 5, closing: 10 }, gone)
    }
    lobby.wake = wait
    wait()
  }
  const paceOf = (item) => item.day && settings.gentle && cycleOf(pathChoice) > 1 && item.paces?.length > 1 ? 1 : usualPace(item)
  function weekly() {
    const week = ['lights-low', 'sama-vritti', 'minute', 'long-exhale', 'anulom-vilom', 'before-speaking', 'quiet-noise']
    return { ...describe(lookup(week[new Date().getDay()])), weekly: true }
  }
  // A tap on "Begin" in a reminder. It uses the person's usual choices, so it never adds a hold.
  function beginNow(what) {
    if (session || blocked()) return
    if (what === 'calm') {
      // For someone who needs a breath before anything else.
      const item = lookup('long-exhale')
      return begin(item, { ...preferencesFor(item), minutes: 1, paced: true, settle: 0 })
    }
    const c = character(), n = pathChoice.lessons.length
    const item = what !== 'today' || !c ? describe(lookup('minute')) : n === 21 ? weekly()
      : describe(lessonFor(c.id, dayNow()))
    beginUsual(shut(item) ? weekly() : item)
  }
  function finish(entry, prior, seconds) {
    const n = pathChoice.lessons.length
    const report = n === 21 && prior === 20
      ? 'Day 21 complete. Your cup is waiting, and so is a new path.'
      : entry.replay
      ? 'Replay complete. Your next lesson is still waiting.'
      : entry.day
        ? n > prior
          ? 'Day ' + n + ' complete · ' + stage(n)
          : 'Your path is already up to date today.'
        : entry.programme
      ? plus.finished()
      : 'A moment for yourself.'
    changeTab(entry.day || entry.weekly || !pathChoice.character ? 'practice' : 'explore')
    $('details').innerHTML =
      `${thanks()}<p class="note">${report} · ${clock(seconds)}</p><button id="done" class="primary wide">Keep this pace</button>`
    feedback($('details'))
    offerShare($('details'))
    // Three easy days first. Then a longer practice is one tap away, and never automatic.
    if (n === 3 && prior === 2 && pathChoice.minutes === 1) {
      $('done').insertAdjacentHTML('afterend', '<button class="chip wide" id="growFive">Make tomorrow 5 minutes</button>')
      $('growFive').onclick = () => {
        storePath({ minutes: 5 })
        $('growFive').disabled = true
        content('growFive', 'Tomorrow is 5 minutes')
      }
    }
    modal('details', 'Practice complete')
    $('done').onclick = () => {
      if (n > prior) shelf.reveal(n === 21 ? 0 : n, true)
      else sheet.close()
    }
  }
  const { APP_SHARE_URL, card, summarise, usual, letter, paint, duration, hourName } = PranatmaFactory
  // Names that ship with the app. A rhythm someone named stays private.
  function technique(record) {
    if (title(record)) return title(record)
    if (record.practice === 'flow') return 'A flow of techniques'
    const own = characters.find((c) => c.id === record.character)
    if (own) return own.practice
    if (record.free === true) return 'Natural breath'
    return archivedNames[record.id] || practices[record.id]?.name || 'My own rhythm'
  }
  const kind = (record) => {
    if (record.day || record.character) return 'your path'
    const name = technique(record)
    return { 'Natural breath': 'natural breathing', 'My own rhythm': 'your own rhythm' }[name] || name
  }
  const spokenRhythm = (record) =>
    typeof record.rhythm === 'string' && record.rhythm !== 'Own pace' ? record.rhythm.split(' · stepped')[0].slice(0, 40) : 'At my own pace'
  const tally = () => summarise(historyLog, pathChoice.active, new Date(), kind)
  const sundayLetter = () => letter(historyLog, pathChoice.active, new Date(), kind)
  const cards = {
    session: (record) => ({ card: card('session', { record, technique: technique(record), rhythm: spokenRhythm(record) }) }),
    award: (day, path) => ({ day, path, card: card('award', { day, name: shelf.name(day, path), cycle: shelf.crown(day, path) + 1 }) }),
    journey: () => {
      const c = character()
      return { ring: pathChoice.lessons.length, card: card('journey', { summary: tally(), shields: shelf.count(), character: c && c.name + ' · ' + c.title }) }
    },
    week: () => ({ card: card('week', { letter: sundayLetter() }) }),
  }
  const picture = async (src) => {
    const img = new Image()
    img.src = src
    await img.decode()
    return img
  }
  let speckle
  function grain() {
    if (speckle) return speckle
    speckle = document.createElement('canvas')
    speckle.width = speckle.height = 128
    const ctx = speckle.getContext('2d'), dots = ctx.createImageData(128, 128)
    for (let i = 0; i < dots.data.length; i += 4) {
      dots.data.fill(Math.random() * 255, i, i + 3)
      dots.data[i + 3] = 255
    }
    ctx.putImageData(dots, 0, 0)
    return speckle
  }
  // The last few pictures stay ready, so sharing the same moment twice is instant.
  const drawn = new Map()
  function postcard({ card, day, ring, path }, look) {
    const c = character()
    const key = [look, c?.id, day, ring, card.key].join('|')
    if (!drawn.has(key)) {
      if (drawn.size > 3) drawn.delete(drawn.keys().next().value)
      const job = (async () => {
        const face = art(c?.id || 'ember', c?.color || '#ffbf68')
        const [relic, crest] = await Promise.all([picture(day === undefined ? face : shelf.art(day, shelf.crown(day, path), false, path)), day === undefined ? null : picture(face),
          document.fonts.load('500 86px Lora', 'Prāṇātma'), document.fonts.load('500 42px DM', 'Prāṇātma')])
        const paper = document.createElement('canvas')
        paper.width = 1080
        paper.height = 1920
        paint(paper.getContext('2d'), card, { look, link: APP_SHARE_URL, relic, crest, ring: day === undefined ? ring : day || 21, laurel: day !== undefined, grain: grain() })
        return paper.toDataURL('image/png')
      })()
      drawn.set(key, job)
      job.catch(() => drawn.delete(key))
    }
    return drawn.get(key)
  }
  const words = (made) => made.card.text + ' ' + APP_SHARE_URL
  // Opens the phone's own share sheet. False means this browser has none.
  async function send(made, look) {
    const src = await postcard(made, look)
    if (window.Android?.exportCard) {
      window.Android.exportCard(src, words(made), false)
      return true
    }
    if (!navigator.share || !navigator.canShare) return false
    const bytes = Uint8Array.from(atob(src.split(',')[1]), (ch) => ch.charCodeAt(0))
    const payload = { files: [new File([bytes], 'Prāṇātma.png', { type: 'image/png' })], title: 'Prāṇātma', text: made.card.text, url: APP_SHARE_URL }
    if (!navigator.canShare(payload)) return false
    try {
      await navigator.share(payload)
    } catch (e) {
      if (e.name !== 'AbortError') return false
    }
    return true
  }
  // One tap shares. The picture's style is there for anyone who wants it.
  function shareOn(button, make) {
    button.onclick = async () => {
      if (button.getAttribute('aria-busy')) return
      button.setAttribute('aria-busy', 'true')
      const made = make()
      try {
        if (!(await send(made, settings.card))) style(made)
      } catch {
        style(made)
      }
      button.removeAttribute('aria-busy')
    }
  }
  function offerShare(container, make = cards.session.bind(null, historyLog[0]), label = 'Share this pause') {
    const box = document.createElement('div')
    box.className = 'share'
    box.innerHTML = `<button class="chip wide" data-share>${label}</button><button class="link" data-style>Preview or change style</button>`
    shareOn(box.firstElementChild, make)
    box.lastElementChild.onclick = () => style(make())
    container.append(box)
  }
  function style(made) {
    $('details').innerHTML = `
      <img id="postcard" alt="" hidden>
      <div class="tray" id="cardLook" role="group" aria-label="Picture style">${['dusk', 'dawn'].map((v) => `<button data-look="${v}">${v === 'dusk' ? 'Dusk' : 'Dawn'}</button>`).join('')}</div>
      <button class="primary wide" id="sendCard">Share</button>
      <button class="chip wide" id="saveArt">Download PNG</button>
      <button class="chip wide" id="copyInvite">Copy invite link</button>
      <p class="fine" role="status" id="shareStatus">Only what you see here is shared. Notes and feelings stay private.</p>`
    modal('details', 'Your card')
    const image = $('postcard'), note = $('shareStatus')
    image.alt = [made.card.eyebrow, ...made.card.big, ...made.card.small].join(' ')
    async function show() {
      const look = settings.card
      for (const b of $('cardLook').querySelectorAll('button')) b.setAttribute('aria-pressed', b.dataset.look === look)
      try {
        const src = await postcard(made, look)
        if (!image.isConnected || settings.card !== look) return
        image.src = src
        image.hidden = false
      } catch {
        note.textContent = 'You can still copy the invite link.'
      }
    }
    $('cardLook').onclick = (e) => {
      const { look } = e.target.dataset
      if (!look) return
      settings.card = look
      save('preferences', settings)
      show()
    }
    const failed = () => { note.textContent = 'Download the picture or copy the link instead.' }
    $('sendCard').onclick = () => send(made, settings.card).then((sent) => { if (!sent) failed() }, failed)
    $('saveArt').onclick = async () => {
      try {
        const src = await postcard(made, settings.card)
        if (window.Android?.exportCard) return window.Android.exportCard(src, words(made), true)
        download(src, 'Prāṇātma.png')
      } catch { note.textContent = 'You can still copy the invite link.' }
    }
    $('copyInvite').onclick = async () => {
      try {
        await navigator.clipboard.writeText(APP_SHARE_URL)
        note.textContent = 'Link copied.'
      } catch {
        note.innerHTML = `<input readonly aria-label="Invite link" value="${APP_SHARE_URL}">`
        note.firstElementChild.select()
        if (document.execCommand?.('copy')) note.textContent = 'Link copied.'
      }
    }
    show()
  }
  function download(href, name) {
    const a = document.createElement('a')
    a.href = href
    a.download = name
    a.click()
  }
  let insight = 'times'
  const capital = (text) => text[0].toUpperCase() + text.slice(1)
  function journeyPage() {
    const s = tally(), post = sundayLetter(), n = pathChoice.lessons.length
    const count = s.calendar.filter((d) => d.active).length
    const tile = (value, name, detail) => `<div class="tile"><b>${value}</b><span>${name}</span><small>${detail}</small></div>`
    const days = (n) => n + (n === 1 ? ' day' : ' days')
    $('story').innerHTML = `<div class="gift"><h2>${s.hero}</h2><p>${s.sessions ? [s.breaths ? s.breaths.toLocaleString('en') + (s.breaths === 1 ? ' calm breath.' : ' calm breaths.') : '', days(s.days) + ' you chose peace.'].filter(Boolean).join(' ') : 'Whenever you like. Nothing here keeps score.'}</p></div>
    ${post ? `<div class="menu"><button id="openLetter"><span>${read('letterRead', '') === post.key ? 'Your Sunday letter' : 'A new Sunday letter'}</span>${icon('arrow')}</button></div>` : ''}
    <div class="tiles">
    ${!s.sessions ? '' : tile(capital(duration(s.seconds)), 'Time in stillness', 'About ' + duration(s.average) + ' each time') +
      tile(s.sessions, s.sessions === 1 ? 'Session' : 'Sessions', s.breaths ? s.breaths.toLocaleString('en') + ' counted breaths' : 'At your own pace') +
      tile(s.days, s.days === 1 ? 'Day you came' : 'Days you came', s.best > 1 ? 'Best run so far, ' + days(s.best) : 'Any day is a good day')}
    <button class="tile" id="openShelf"><b>${n} / 21</b><span>Path practices</span><small>Cycle ${cycleOf(pathChoice)} · See my shields</small></button></div>
    <h2>Your last 28 days</h2>
    <div class="calm" role="img" aria-label="${count} of the last 28 days had a practice">${s.calendar.slice(0, 7).map((d) => `<small>${d.date.toLocaleDateString(undefined, { weekday: 'narrow' })}</small>`).join('')}${s.calendar.map((d, i) => `<i class="${d.active ? 'lit' : ''}${i === 27 ? ' now' : ''}"></i>`).join('')}</div>
    <p>${count ? days(count) + ' with a quiet moment. The others were simply days.' : 'Every day here is open.'}</p>
    ${s.pattern ? `<h2>Your quiet pattern</h2><p>${s.pattern}</p>
    <div class="tray" id="insight" role="group" aria-label="Look closer"><button data-insight="times">Time of day</button><button data-insight="mix">Practices</button><button data-insight="feelings">How it felt</button></div><div id="bars"></div>` : ''}`
    if (s.sessions) {
      $('story').querySelector('.tiles').insertAdjacentHTML('afterend', `<div class="menu"><button id="openPatterns"><span>Your patterns<small>What tends to leave you calmer</small></span>${icon('arrow')}</button></div>`)
      $('openPatterns').onclick = plus.patternPage
    }
    if (s.sessions) offerShare($('story').querySelector('.gift'), cards.journey, 'Share my journey')
    $('openShelf').onclick = shelf.show
    if (post) $('openLetter').onclick = openLetter
    if (!s.pattern) return
    const bars = () => {
      for (const b of $('insight').querySelectorAll('button')) b.setAttribute('aria-pressed', b.dataset.insight === insight)
      const rows = s[insight], most = Math.max(1, ...rows.map((r) => r.count))
      $('bars').innerHTML = rows.map((r) => `<div class="bar"><span>${capital(r.name)}</span><b>${r.count}</b><svg viewBox="0 0 100 8" preserveAspectRatio="none" aria-hidden="true"><rect width="${(r.count / most) * 100}" height="8"/></svg></div>`).join('') +
        (insight !== 'feelings' ? '' : `<p class="note">${rows.length ? '🔒 Only you can see this. It is never on a shared picture.' : 'Choose how you feel after a practice and it will gather here, only for you.'}</p>`)
    }
    $('insight').onclick = (e) => {
      if (!e.target.dataset.insight) return
      insight = e.target.dataset.insight
      bars()
    }
    bars()
    gliding($('insight'))
  }
  function openLetter() {
    const post = sundayLetter()
    if (!post) return
    const show = (key) => new Date(key + 'T12:00:00').toLocaleDateString(undefined, { day: 'numeric', month: 'long' })
    $('details').innerHTML = `<div class="letter"><p class="strand">${show(post.from)} to ${show(post.key)}</p>${post.lines.map((l) => `<p>${l}</p>`).join('')}<p>With care,<br>Prāṇātma</p></div><p class="note">🔒 Written on this phone, from your own sessions. Nobody else can read it.</p>`
    if (post.sessions) offerShare($('details'), cards.week, 'Share my week')
    modal('details', 'A letter for you')
    save('letterRead', post.key)
    if ($('letterLink')) $('letterLink').remove()
    journeyPage()
  }
  function exportHistory() {
    $('details').innerHTML = `<p>This saves a file with every session on this phone: dates, techniques, times, feelings and your private reflections. Keep it somewhere only you can open.</p><button class="primary wide" id="saveHistory">Save the file</button><p class="note" role="status" id="historyStatus"></p>`
    modal('details', 'Export my history')
    $('saveHistory').onclick = () => {
      const { lessons, active, advanced, completed } = pathChoice
      const json = JSON.stringify({ app: 'Prāṇātma', format: 1, exported: new Date().toISOString(), sessions: [...historyLog, ...setAside], path: { character: pathChoice.character, lessons, active, advanced, completed } }, null, 2)
      if (window.Android?.saveHistory) return window.Android.saveHistory(json, false)
      const url = URL.createObjectURL(new Blob([json], { type: 'application/json' }))
      download(url, 'pranatma-history.json')
      setTimeout(() => URL.revokeObjectURL(url), 10000)
      content('historyStatus', 'Your browser is saving the file.')
    }
  }
  const many = (n, word) => n.toLocaleString() + ' ' + word + (n === 1 ? '' : 's')
  function keepSafe() {
    const automatic = !!window.Android?.keepProgress
    $('details').innerHTML = `${automatic ? `<div class="panel"><label class="row"><span>Phone backup<small>Comes back by itself on your next phone</small></span><input type="checkbox" id="phoneBackup" ${settings.backup ? 'checked' : ''}></label></div>` : ''}
    <div class="menu"><button id="lockCopy"><span>Save a locked copy</span>${icon('arrow')}</button><button id="openCopy"><span>Open a saved copy</span>${icon('arrow')}</button></div>
    ${automatic ? '<details><summary>How phone backup works</summary><p>Android puts a copy of your progress and reflections in the private backup of your Google account, locked by your screen lock. We never see it. Sign in to a new phone with the same account and install the app again, and your path is there.</p><p>It needs Android 9 or later, a screen lock, and backup switched on in your phone’s settings. It usually runs overnight on Wi-Fi. Switch it off here and the next backup is empty.</p></details>' : ''}
    <p class="note">A locked copy is a file only your password can open. Keep it anywhere you like.</p>`
    modal('details', 'Keep my progress')
    if (automatic)
      $('phoneBackup').oninput = (e) => {
        settings.backup = e.target.checked
        save('preferences', settings)
        writeCopy()
      }
    $('lockCopy').onclick = lockCopy
    $('openCopy').onclick = openCopy
  }
  const secret = (id, label, use) => `<label class="field">${label}<input id="${id}" type="password" maxlength="128" autocomplete="${use}-password" autocapitalize="off" spellcheck="false"></label>`
  // Locking takes a moment on purpose. It makes a stolen file slow to guess.
  function lockCopy() {
    $('details').innerHTML = `<p>Choose a password you will remember. Your notes and feelings are inside, so nobody can reset it, not even us.</p>${secret('newPassword', 'Password, 8 characters or more', 'new')}${secret('samePassword', 'Type it again', 'new')}<p class="note" role="status" id="copyStatus"></p><button class="primary wide" id="saveCopy">Save the locked copy</button>`
    modal('details', 'Save a locked copy')
    $('saveCopy').onclick = async () => {
      const word = $('newPassword').value
      const wrong = word.length < vault.SHORTEST ? 'Use 8 characters or more.' : word !== $('samePassword').value ? 'The two passwords are different.' : !window.crypto?.subtle ? 'This phone’s web view is too old to lock a file. Update Android System WebView and try again.' : ''
      if (wrong) return content('copyStatus', wrong)
      $('saveCopy').disabled = true
      content('copyStatus', 'Locking your copy…')
      let file = ''
      try {
        file = await vault.lock(vault.pack((key) => localStorage.getItem(key), Date.now()), word)
      } catch { /* Said below. */ }
      if (!$('saveCopy')) return
      $('saveCopy').disabled = false
      if (!file || file.length > vault.LIMIT) return content('copyStatus', 'Couldn’t lock the copy. Please try again.')
      $('newPassword').value = $('samePassword').value = ''
      content('copyStatus', 'Locked. Now choose where to keep it.')
      if (window.Android?.saveHistory) return window.Android.saveHistory(file, true)
      const url = URL.createObjectURL(new Blob([file], { type: 'application/json' }))
      download(url, 'pranatma-backup.json')
      setTimeout(() => URL.revokeObjectURL(url), 10000)
    }
  }
  function openCopy() {
    $('details').innerHTML = '<p>Choose the file you saved. It is called pranatma-backup unless you renamed it.</p><button class="primary wide" id="chooseCopy">Choose the file</button><p class="note" role="status" id="copyStatus"></p>'
    modal('details', 'Open a saved copy')
    window.copyReady = () => $('chooseCopy') && chosen(window.Android.takeCopy())
    $('chooseCopy').onclick = () => {
      if (window.Android?.openCopy) return window.Android.openCopy()
      const input = document.createElement('input')
      input.type = 'file'
      input.accept = '.json,application/json'
      input.onchange = () => {
        const reader = new FileReader()
        reader.onloadend = () => $('chooseCopy') && chosen(reader.result)
        if (input.files[0]) reader.readAsText(input.files[0])
      }
      input.click()
    }
  }
  function chosen(file) {
    if (!vault.isLocked(file)) return content('copyStatus', 'That file isn’t a locked copy from Prāṇātma. Try another one.')
    $('details').innerHTML = `${secret('copyPassword', 'Password for this copy', 'current')}<p class="note" role="status" id="copyStatus"></p><button class="primary wide" id="unlockCopy">Unlock</button>`
    $('copyPassword').focus()
    $('unlockCopy').onclick = async () => {
      const go = $('unlockCopy')
      go.disabled = true
      content('copyStatus', 'Unlocking…')
      const copy = await vault.unlock(file, $('copyPassword').value).catch(() => null)
      if (!go.isConnected) return
      go.disabled = false
      if (!copy) return content('copyStatus', 'That password didn’t open it. Check it and try again.')
      review(copy)
    }
  }
  // Nothing on this phone changes until a person has seen what is inside.
  function review(copy) {
    const { path } = copy.data
    const who = characters.find((c) => c.id === PranatmaFactory.restoreProgress(path ? JSON.parse(path) : null).character)
    const here = historyLog.length || pathChoice.lessons.length
    $('details').innerHTML = `<h2>${who ? who.name : 'Your practice'}</h2><p>${many(copy.sessions, 'session')} · ${many(copy.days, 'day')} practised${copy.saved ? '<br>Saved ' + new Date(copy.saved).toLocaleDateString(undefined, { dateStyle: 'long' }) : ''}</p>${here ? `<p>This takes the place of the ${many(historyLog.length, 'session')} on this phone.</p>` : ''}<button class="primary wide" id="useCopy">${here ? 'Replace with this copy' : 'Bring it back'}</button><button class="chip wide" id="leaveCopy">Not now</button><p class="note" role="status" id="copyStatus"></p>`
    $('leaveCopy').onclick = () => sheet.close()
    $('useCopy').onclick = () => {
      if (session) end()
      let done = false
      try {
        done = bring(copy)
      } catch { /* Said below. */ }
      if (!done) return content('copyStatus', 'This phone couldn’t save it. Nothing has changed.')
      $('useCopy').disabled = true
      writeCopy()
      content('copyStatus', 'Bringing everything back…')
      // The browser writes storage in its own time. A short wait lets it finish before the player reopens.
      setTimeout(() => window.Android?.restart ? window.Android.restart() : location.reload(), 400)
    }
  }
  function privacy() {
    $('details').innerHTML =
      '<p>Your practice is private to you. No account and no analytics. We never receive any of it.</p><details><summary>What stays here</summary><p>Your character, comfort settings, rhythm and practice dates stay in local storage. Your plan and the flows you make stay here too. Each completion can include its source, technique, time, duration, breath count, planned rhythm, optional feeling and private reflection. Quiz answers and breath timings are discarded. If you match your breath, only the starting counts are kept. Your totals and Sunday letter are worked out on this phone from those records. No camera or microphone is used.</p></details><details><summary>Retention and deletion</summary><p>History has no automatic expiry. Anyone with access to this unlocked profile can read it. Storage limits, clearing browser data or uninstalling can cause loss. Settings → Reset local data erases this installation’s records. Settings → Keep my progress can bring it back: Android’s own backup carries a copy, with your reflections, in your Google account, locked by your screen lock. You can switch that off. A locked copy opens only with your password. After a reset, the next phone backup is empty. Settings → Export my history saves a readable file, with your reflections, where you choose.</p></details><details><summary>Sharing and connections</summary><p>Reminders run locally at the times you choose. Android may request notification permission. Reset turns reminders off. A running practice stays in Android’s notification with its name until you end it. The player blocks network loads. A YouTube button opens that video in YouTube or your browser, under their own terms. Web hosts may log requests and IP addresses. A shared picture shows your character and only the words you see on it, such as a technique, minutes, days and shields. Your notes, answers, feelings and the names you give rhythms stay here. Exported copies may remain with other apps after reset.</p></details><details><summary>Buying Plus</summary><p>Google Play handles the payment, and a yearly plan is changed or cancelled there. The app only learns whether this Google account has Plus and which kind, and keeps that answer on this phone. We never see your name, card or address.</p></details><h2>Practice safely</h2><p>' + wellnessNotice + ' Characters are creative prompts.</p><p>' +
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
        (!sheet.open || $('details').querySelector('.award, .shelf')) &&
        !$('discovery').open &&
        (shownDay !== localDay() || shownHour !== new Date().getHours())
      ) {
        const current = $('pathPages').querySelector('[aria-pressed=true]')
        home()
        if (current && !current.hidden) selectPage(current)
      }
    }
    document.addEventListener('visibilitychange', refreshToday)
    window.addEventListener('focus', refreshToday)
    document.addEventListener('visibilitychange', () => !document.hidden && lobby.wake?.())
    sheet.addEventListener('close', () => tab === 'explore' && $('together') && !session && explore($('showMoments').getAttribute('aria-pressed') === 'true' ? 'moments' : 'techniques'))
    sheet.addEventListener('close', refreshToday)
    $('comfort').insertAdjacentHTML('beforeend', '<p class="note">' + wellnessNotice + '</p>' + policyLink)
    $('privacy').onclick = privacy
    $('seatGuide').insertAdjacentHTML('beforeend', seat())
    $('seatGuide').onclick = openBreath
    $('letGo').onclick = () => {
      if (!session || session.trial || performance.now() < session.guard) return
      session.own = true
      hush()
      still()
      silence()
      updateControls()
      render()
    }
    function route() {
      if (!pathChoice.character || session || sheet.open) return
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
  return { describe, preferencesFor, begin, offer, technique, host, thanks, settle, init, home, explore, blocked, openBreak, beginNow, title, revisit, finish, offerShare, tomorrow, choosePath, shareAward: (button, day, path) => shareOn(button, () => cards.award(day, path)), styleAward: (day, path) => style(cards.award(day, path)), journeyPage, exportHistory, keepSafe, openCopy }
})()
