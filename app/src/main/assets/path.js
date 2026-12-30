'use strict'
const wellnessNotice = 'This app is not a medical device and does not diagnose, treat, cure, or prevent any medical condition. Always consult a healthcare professional for medical advice, diagnosis, or treatment.'
const policyLink = '<a class="policy-link" href="https://pranatma.com/privacy/" rel="noreferrer">Privacy policy</a>'
const trail = (() => {
  const { characters, art, lesson, quick, standalone, modes, stage, localDay, compilePractice, timing, usualPace } =
    PranatmaFactory
  const catalogue = [...quick, ...standalone]
  const lookup = (id) => catalogue.find((item) => item.id === id)
  function describe(item) {
    if (pathChoice.quiet && item.mode === 'sound')
      return { ...item, prompt: 'Quiet practice is on. Let each breath leave softly and imagine the sound.' }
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
      return `<g transform="translate(${x} ${y})" class="${i < n ? i === n-1 ? 'earned latest' : 'earned' : ''}">${i < n ? '<path d="M0-7Q1-1 6 0Q1 1 0 7Q-1 1-6 0Q-1-1 0-7"/>' : '<circle r="2.2"/>'}</g>`
    }).join('')
    return `<button id="portraitProfile" aria-label="Profile and settings" ${session ? 'disabled' : ''} class="jewel tier-${tier}" style="--stone:${c?.color || '#ffd391'}">${image(c?.id || 'ember')}<svg aria-hidden="true" viewBox="0 0 360 360">
    <circle cx="180" cy="180" r="159" class="orbit" />
    <circle cx="180" cy="180" r="159" class="orbit filled" pathLength="21" stroke-dasharray="${n} 21" transform="rotate(-90 180 180)"/>
    ${tier ? Array.from({ length: 42 }, (_, i) => `<path class="ray" transform="rotate(${(i * 360) / 42} 180 180)" d="M180 33Q${tier === 1 ? 185 : 195} ${tier === 1 ? 21 : 15} 180 ${tier === 1 ? 14 : 3}Q${tier === 1 ? 175 : 165} 15 180 33Z"/>`).join('') : ''}
    ${stars}</svg></button>`
  }
  let shownDay, shownHour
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
      : 'Prāṇātma · Breath Studio'
    const hour = new Date().getHours()
    shownHour = hour
    const moment = lookup(hour >= 20 || hour < 5 ? 'lights-low' : hour < 12 ? 'minute' : hour < 17 ? 'three-oclock' : 'quiet-noise')
    $('today').innerHTML = `<div class="path-front">
   <div class="path-image"><div class="eyebrow">${label}</div>${jewel(c, n)}
   <button id="changeDirection" class="change">${c ? c.name : 'Find my character'} ${icon('down')}</button></div>
   <div class="path-intro"><div class="strand">${c ? c.practice + (pathChoice.paced ? ' <b class="ratio">' + c.counts.join(' · ') + '</b>' : '') : 'Rediscover the art of breathing'}${c && pathChoice.anchor ? ' · ' + pathChoice.anchor : ''}</div>
    <h1>${completed ? next.title : entry.title}</h1>
    <p>${completed ? intentions[weekday] + ' A new practice tomorrow.' : done ? 'You’ve practised today. Repeat this session whenever you like.' : entry.prompt}</p>
    <div class="begin-row">${session ? '<button class="primary wide" id="returnSession">Return to practice</button>' : completed ? '<button class="primary wide" id="continueWeek">Begin · ' + next.minutes + ' min</button>' : `<button class="primary wide" id="planDay">${icon('play')}${done ? 'Practise again' : 'Begin'} · ${minutes} min</button>`}
    ${c && !session ? '<button id="schedule" class="round" aria-label="Time and daily ritual" title="Time and daily ritual">' + icon('clock') + '</button>' : ''}</div>
    <div class="path-links">${completed && !session ? '<button id="repeatPath">Repeat the path</button>' : '<button id="breatheHere">Breathe now</button>'}<button id="allPractices">Explore all practices</button></div>
   </div></div>`
    if (!session) {
      const shortcut = document.createElement('button')
      shortcut.id = 'momentNow'
      shortcut.innerHTML = image(moment.symbol) + '<span>' + moment.title + '</span><small>' + moment.minutes + ' min</small>' + icon('play')
      shortcut.onclick = () => preview(moment)
      $('today').querySelector('.path-intro').append(shortcut)
      const strip = document.createElement('div')
      strip.className = 'strip'
      strip.id = 'favourites'
      strip.setAttribute('role', 'group')
      strip.setAttribute('aria-label', 'Favourite rhythms')
      savedStrip(strip, savedRhythms.filter((r) => r.pinned))
      if (!strip.hidden) $('today').querySelector('.path-intro').append(strip)
    }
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
    const collection = document.createElement('button')
    collection.id = 'showShelf'
    collection.className = 'wide chip'
    collection.textContent = 'My shelf · ' + shelf.count() + ' / 21'
    collection.onclick = shelf.show
    $('calendar').prepend(collection)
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
  const mudras = {
    vishnu: ['Viṣṇu Mudrā', 'Fold the first two fingers of the right hand. The thumb closes the right nostril and the ring finger closes the left.'],
    yoni: ['Yoni Mudrā', 'Point the first fingers down and the thumbs up, tips touching. Fold the other fingers together and rest at the navel.'],
    chin: ['Chin Mudrā', 'Touch the thumb and first finger. Let the other fingers rest open, palm up on the knee.'],
    jnana: ['Jñāna Mudrā', 'Touch the thumb and first finger. Rest the wrist on the knee and let the other fingers open.'],
    kali: ['Kālī Mudrā', 'Interlace the fingers and point both first fingers up, pressed lightly together at the chest.'],
    anjali: ['Añjali Mudrā', 'Bring the palms together at the heart. Keep the touch light and the shoulders low.'],
    hridaya: ['Hands on the heart', 'Cross both hands over the chest. Feel it soften as the air leaves.'],
    udara: ['Heart and belly', 'Rest one hand on the chest and one on the belly. Let the lower hand move first.'],
    chakra: ['Dharmachakra Mudrā', 'Join the thumb and first finger of each hand. Let the two circles meet in front of the chest.'],
  }
  const photo = (id) => `mudra-${id}.webp`
  // The paired photo comes first. Each breath opens from the hands that go with it.
  const seat = (first) =>
    '<div class="hands" role="group" aria-label="Hand positions">' +
    Object.entries(mudras)
      .sort(([a], [b]) => Number(b === first) - Number(a === first))
      .map(([id, [name, how]]) => `<figure class="mudra"><img src="${photo(id)}" width="640" height="480" loading="lazy" decoding="async" alt="${name} shown by a person"><figcaption><strong>${name}</strong><span>${how}</span></figcaption><div>${standalone.filter((item) => item.mudra === id).map((item) => `<button class="chip" data-breath="${item.id}">${item.title}</button>`).join('')}</div></figure>`)
      .join('') +
    '</div><p class="note">Sit on a chair or cushion with your hips a little higher than your knees. Hand positions are optional. Except for the nostril breaths, the pairings are our suggestion.</p>'
  const openBreath = (e) => {
    const button = e.target.closest('[data-breath]')
    if (button) preview(lookup(button.dataset.breath))
  }
  let category = 'All'
  function explore(group = 'moments') {
    const row = (item) =>
      `<button class="library-item" data-entry="${item.id}">${image(item.symbol)}<span>${item.title}<small>${item.id === 'bhramari' && pathChoice.quiet ? 'Quiet exhale' : item.prompt.split('.')[0]}</small></span>${item.tags ? '' : `<span class="duration">${item.minutes} min</span>`}${icon('arrow')}</button>`
    $('explore').innerHTML =
      `<div class="content library"><div class="lib-title"><div><div class="strand">Choose for this moment</div><h1>Explore</h1></div><button id="tuneNow" class="chip">${icon('tune')}Rhythm</button></div>
   <div class="segments" id="libraryPages" role="group" aria-label="Practice groups">
<button id="showMoments" data-page="moments">Quick breaks</button>
<button id="showTechniques" data-page="techniques">Techniques</button></div>
<div id="moments"><button id="minuteCard" data-entry="minute"><span><strong>One quiet minute</strong><small>At your own pace</small><span class="start-link">${icon('play')} Breathe now</span></span>${image('ember')}</button>
   ${quick.map(row).join('')}</div><div id="techniques" hidden><div class="strip" id="categories" role="group" aria-label="Technique categories">${['All', ...tags, 'Saved'].map((t) => `<button class="chip" data-category="${t}">${t}</button>`).join('')}</div>${standalone.slice(1).map(row).join('')}<div id="mySaved"></div></div>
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
      content('noSaved', category === 'Saved' && !shown ? 'Set your own counts in Rhythm, then save them here.' : '')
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
    options.pace = usualPace(item)
    $('details').innerHTML = `<p class="intent">${item.prompt}</p>
   ${item.paces?.length > 1 ? `<div class="options" id="paces" role="group" aria-label="Counts">${item.paces.map((p, i) => `<button class="chip" data-pace="${i}">${(settings.holdFree ? [p[0], p[2]] : p).filter(Boolean).join(' · ')}</button>`).join('')}</div>` : ''}
   ${item.replay ? '<p class="note">Replay · This counts as practice and leaves your next lesson in place.</p>' : ''}
   ${item.day ? `<div class="options">${[1, 5, 12, 20].map((n) => `<button id="minute${n}" data-minutes="${n}" class="chip">${n} min</button>`).join('')}</div>` : ''}
   ${item.tags ? '<label class="row" id="lengthRow"><span>Length<small id="lengthTime"></small></span><input type="range" id="length" aria-label="Length in minutes" min="1" max="30" step="1"></label>' : ''}
   <div id="outline" aria-live="polite"></div>
   ${!options.paced && (choice || item.mode !== 'natural') && !(options.quiet && voiced(item.mode)) ? check('useCounts', 'Try counts for this session') : ''}
   ${choice ? check('variation', variationText) : ''}
   ${item.deeper && options.paced && !settings.holdFree ? check('deeper', `Deeper version<small>${timing([...item.deeper])} to begin, then your usual rhythm</small>`) + '<p id="holdNote" class="note" hidden>This adds breath holds. Keep them light and let go early if you feel any strain. Skip it if you are pregnant or have a heart, blood pressure or abdominal condition.</p>' : ''}
   ${options.paced && (item.mode !== 'natural' || choice) && !(options.quiet && voiced(item.mode)) ? check('noCounts', 'Use my own pace') : ''}
   <details class="tweaks"><summary>More options</summary>${check('extra', 'Include more short sets with rests')}${slider('settle', 'Settle in')}${slider('closing', 'Closing rest')}${check('bell', 'Bell at the start and end')}
   </details>
   ${item.more ? `<details class="tweaks"><summary>${item.more[0]}</summary><p class="note">${item.more[1]}</p></details>` : ''}
   <details class="tweaks" id="seat"><summary>${item.mudra ? `<img src="${photo(item.mudra)}" alt="">Hands · ${mudras[item.mudra][0]}` : 'Mudra &amp; seat'}</summary>${seat(item.mudra)}</details>
   <p class="note">Sit tall and easy. Traditionally practised before a meal.</p>
   <button id="beginPlan" class="primary wide"></button><details class="precautions"><summary>Practice precautions ⓘ</summary><p class="note">${caution}</p></details>`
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
      if ($('deeper')) {
        $('deeper').disabled = !options.paced
        $('holdNote').hidden = !built.deeper
      }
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
      if (session) return
      changeTab('sanctuary')
      plan = compilePractice(item, options)
      plan.restart = () => ({ ...compilePractice(item, { ...options, skipOpening: true }), restart: plan.restart })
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
      `<p class="note">${report} · ${clock(seconds)}</p><button id="done" class="primary wide">Keep this pace</button>`
    offerShare($('details'))
    modal('details', 'Practice complete')
    $('done').onclick = () => {
      if (n > prior) shelf.reveal(n === 21 ? 0 : n)
      else sheet.close()
    }
  }
  const { APP_SHARE_URL } = PranatmaFactory
  const invitation = 'Take a quiet minute with me on Prāṇātma.'
  async function postcard(day) {
    const c = character()
    const ember = new Image()
    ember.src = day !== undefined ? shelf.art(day) : art(c?.id || 'ember', c?.color || '#ffbf68')
    await Promise.all([ember.decode(), document.fonts.load('500 86px Lora', 'Prāṇātma'),
      document.fonts.load('500 42px DM', 'Prāṇātma')])
    const paper = document.createElement('canvas')
    paper.width = 1080
    paper.height = 1920
    const ctx = paper.getContext('2d')
    const sky = ctx.createLinearGradient(0, 0, 0, 1920)
    for (const [y, tone] of [
      [0, '#080f1b'],
      [0.43, '#181a24'],
      [0.68, '#805c32'],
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
    for (const [index, color] of ['#4c392c', '#302736', '#1a1f33', '#0a1424'].entries()) {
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
    if (day === undefined) ctx.drawImage(ember, 160, 316, 760, 760)
    else ctx.drawImage(ember, 214, 350, 652, 652)
    ctx.save()
    ctx.translate(540, 167)
    ctx.strokeStyle = '#ffd18d'
    ctx.lineWidth = 3
    for (const angle of [-64,-32,0,32,64]) {
      ctx.save()
      ctx.rotate(angle * Math.PI / 180)
      ctx.stroke(new Path2D('M0 0 Q-37 -35 0 -78 Q37 -35 0 0Z'))
      ctx.restore()
    }
    ctx.restore()
    ctx.textAlign = 'center'
    function line(value, y, font, color = '#fff3dd') {
      ctx.font = font
      ctx.fillStyle = color
      ctx.fillText(value, 540, y, 980)
    }
    line('Prāṇātma', 294, '500 86px Lora')
    if (day !== undefined) {
      line(shelf.name(day), 1080, '500 66px Lora')
      line(day ? 'DAY ' + day + '   /   21' : '21 DAYS COMPLETE', 1165, '500 40px DM', '#ffd18d')
      line(day ? 'I made time' : 'I came back', 1400, '500 100px Lora')
      line(day ? 'for a breath.' : 'for 21 days.', 1524, '500 100px Lora')
      line('Join me for a quiet minute.', 1700, '46px DM')
    } else {
      line(c ? c.name + ' · ' + c.title : 'A moment of quiet', 1080, '500 61px Lora')
      line('✧   DAY ' + Math.min(21, Math.max(1, pathChoice.lessons.length)) + '   ✧', 1165, '500 40px DM', '#ffd18d')
      line('Take a quiet', 1395, '500 104px Lora')
      line('minute with me', 1516, '500 104px Lora')
      line('Sit somewhere safe. Soften your shoulders.', 1660, '42px DM')
      line('Breathe at your own pace.', 1720, '42px DM')
    }
    line(APP_SHARE_URL, 1830, '500 42px DM', '#ffd18d')
    return paper.toDataURL('image/png')
  }
  function offerShare(container) {
    feedback(container)
    const b = document.createElement('button')
    b.id = 'previewInvite'
    b.className = 'chip wide'
    b.textContent = 'Preview an invitation'
    b.onclick = () => share()
    container.append(b)
  }
  async function share(day) {
    const award = day !== undefined
    const text = award ? (day ? 'Day ' + day + ' · I earned the ' + shelf.name(day) + ' shield on Prāṇātma.' : 'I completed the 21-day path on Prāṇātma!') : invitation
    $('details').innerHTML = `
      <img id="postcard" alt="${award ? shelf.name(day) : 'Your character and path day'} over golden hills" hidden>
      <p class="note">${award ? 'Only your award and progress appear on the card.' : 'The image includes your character and path day.'}</p>
      <textarea id="inviteText" rows="2" aria-label="Invitation" readonly>${text} ${APP_SHARE_URL}</textarea>
      <button class="primary wide" id="sendText" hidden>${award ? 'Share award' : 'Share invitation'}</button>
      <a class="chip wide" id="saveArt" download="Prāṇātma.png" hidden>Download Image</a>
      <button class="chip wide" id="copyInvite">Copy Invite Link</button>
      <p class="fine" role="status" id="shareStatus">🔒 Stored privately on this device</p>`
    modal('details', 'Invite a friend')
    const card = $('postcard'), note = $('shareStatus'), field = $('inviteText')
    const send = $('sendText'), download = $('saveArt')
    $('copyInvite').onclick = async () => {
      try {
        await navigator.clipboard.writeText(APP_SHARE_URL)
        note.textContent = 'Link copied.'
      } catch {
        field.focus()
        field.setSelectionRange(field.value.indexOf(APP_SHARE_URL), field.value.length)
        note.textContent = document.execCommand?.('copy') ? 'Link copied.' : 'Copy the selected link.'
      }
    }
    try {
      const src = await postcard(day)
      if (!card.isConnected) return
      card.src = src
      card.hidden = download.hidden = false
      if (window.Android?.exportCard) {
        download.href = '#'
        download.onclick = e => {
          e.preventDefault()
          window.Android.exportCard(src, field.value, true)
        }
        send.hidden = false
        send.onclick = () => window.Android.exportCard(src, field.value, false)
      } else {
        download.href = src
        if (!navigator.share || !navigator.canShare) return
        const bytes = Uint8Array.from(atob(src.split(',')[1]), ch => ch.charCodeAt(0))
        const files = [new File([bytes], 'Prāṇātma.png', { type: 'image/png' })]
        const payload = { files, title: 'Prāṇātma', text, url: APP_SHARE_URL }
        if (!navigator.canShare(payload)) return
        send.hidden = false
        send.onclick = async () => {
          try {
            await navigator.share(payload)
          } catch (e) {
            if (e.name !== 'AbortError') note.textContent = 'Download the image or copy the link below.'
          }
        }
      }
    } catch {
      note.textContent = 'You can still copy the invitation link.'
    }
  }
  function privacy() {
    $('details').innerHTML =
      '<p>Your practice is private to this installation. No account, analytics or cloud sync.</p><details><summary>What stays here</summary><p>Your character, comfort settings, rhythm and practice dates stay in local storage. Each completion can include its source, technique, time, duration, planned rhythm, optional feeling and private reflection. Quiz answers and timed exhale samples are discarded. No camera or microphone is used.</p></details><details><summary>Retention and deletion</summary><p>History has no automatic expiry. Anyone with access to this unlocked profile can read it. Storage limits, clearing browser data or uninstalling can cause loss. Settings → Reset local data erases this installation’s records. There is no server backup.</p></details><details><summary>Sharing and connections</summary><p>Reminders run locally at the times you choose. Android may request notification permission. Reset turns reminders off. The player blocks network loads. Web hosts may log requests and IP addresses. Invitation images show your character and path day. Your notes, answers and feelings stay here. Exported copies may remain with other apps after reset.</p></details><h2>Practice safely</h2><p>' + wellnessNotice + ' Characters are creative prompts.</p><p>' +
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
  return { init, home, explore, blocked, openBreak, title, revisit, finish, offerShare, shareAward: share }
})()
