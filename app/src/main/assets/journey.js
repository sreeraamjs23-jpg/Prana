'use strict'
// Discovery owns transient answers. Only an explicit choice commits a profile.
const journey = (() => {
  const { art, Ember, characters, suggest } = PranatmaFactory
  const marker = new Ember()
  const dialog = document.getElementById('discovery')
  const prompts = [
    [
      'When the day goes sideways, what do you notice first?',
      ['My jaw tightens', 'I slow down', 'I jump between tasks', 'I carry everyone’s mood'],
    ],
    [
      'What would you like from this practice?',
      [
        'Switch off',
        'Wake up gently',
        'Stay with one thing',
        'Feel less weighed down',
        'Build a steady practice',
        'Keep a daily ritual',
      ],
    ],
    ['How much room do you have today?', ['A moment', '5 minutes', '12 minutes', '20 minutes']],
    ['What would feel comfortable today?', ['Follow easy counts', 'Use my own pace', 'I’m unsure']],
  ]
  const hints = ['Relax your jaw', 'Sit tall', 'Follow one thread', 'Soften your shoulders']
  let answers = [],
    manual = -1,
    quiet = false,
    stack = [],
    screen = '',
    marking = null,
    selection
  const photo = (c) => `<img src="${art(c.id, c.color)}" alt="">`
  const button = (id, text, cls = '') => `<button id="${id}" class="${cls}">${text}</button>`
  const arrow = '<svg aria-hidden="true" viewBox="0 0 24 24"><path d="M4 12H20M13 5l7 7-7 7"/></svg>'
  const safe =
    'Sit somewhere safe. Keep breathing easily. If pregnant, lactating, managing heart, blood pressure or abdominal conditions, or recovering from surgery, keep Hold-free mode on and consult a clinician or qualified teacher.'
  function clear() {
    interrupt()
    answers = []
    manual = -1
    stack = []
    selection = null
    screen = ''
    quiet = pathChoice.quiet
  }
  function reset() {
    clear()
    dialog.close()
    dialog.textContent = ''
    badge()
  }
  function badge() {
    const c = characters.find((item) => item.id === pathChoice.character)
    $('identity').innerHTML = (c ? photo(c) : icon('lotus')) + 'Prāṇātma' + icon('down')
    $('identity').setAttribute(
      'aria-label',
      c ? 'Profile and settings · ' + c.name : 'Profile and settings',
    )
    $('pathCard').innerHTML =
      (c ? photo(c) : icon('lotus')) +
      '<span>' +
      (c ? c.name : 'Find my character') +
      '<small>' +
      (c
        ? [c.practice, pathChoice.spark ? 'Spark earned' : 'Try three breaths', anchorName()]
            .filter(Boolean)
            .join(' · ')
        : 'A short introduction to six ways to practise') +
      '</small></span>' +
      arrow
  }
  function leave(next) {
    if (!pathChoice.character) return
    if (window.Android?.routine && !read('introduced', false))
      return setupDaily(() => depart(next))
    depart(next)
  }
  function depart(next) {
    if (!savedPath && !read('path', null)) storePath({})
    reset()
    changeTab(pathChoice.character ? 'practice' : 'sanctuary')
    refreshSettings()
    if (tab === 'practice') trail.home()
    else $('identity').focus()
    if (typeof next === 'function') next()
  }
  let transition = 0
  function attune() {
    const token = ++transition
    const start = performance.now()
    show('attune')
    shimmer('rise')
    function frame(now) {
      if (screen !== 'attune' || token !== transition || !dialog.open) return
      const elapsed = now - start
      if (elapsed >= 2600) {
        if (!document.hidden) softTap(true)
        show('reveal', false)
        return
      }
      content('journeyTitle', ['Listening to your rhythm...', 'Attuning your breath...', 'Revealing your archetype...'][Math.floor(elapsed / 900)])
      requestAnimationFrame(frame)
    }
    requestAnimationFrame(frame)
  }
  function back() {
    if (!stack.length) {
      if (!pathChoice.character && screen !== 'welcome') show('welcome', false)
      else leave()
      return
    }
    const previous = stack.pop()
    selection = previous.selection
    manual = previous.manual
    show(previous.screen, false)
  }
  function open() {
    if (session) return
    clear()
    silence()
    if (pathChoice.character) {
      selection = { ...pathChoice, source: 'saved' }
      show('reveal')
    } else show('welcome')
  }
  function show(next, push = true) {
    interrupt()
    if (push && screen) stack.push({ screen, selection: selection && { ...selection }, manual })
    screen = next
    cancelAnimationFrame(idleFrame)
    const intro = next === 'welcome'
    const aside = intro
      ? '<span class="brand">' + icon('lotus') + 'Prāṇātma</span>'
      : button('backStep', arrow + 'Back')
    dialog.innerHTML = `<div class="journey-shell"><div class="journey-bar">${aside}${pathChoice.character && next !== 'complete' ? button('closeDiscovery', 'Close') : ''}</div><div id="journeyBody" class="scene ${next}"></div></div>`
    if (!intro) $('backStep').onclick = back
    else {
      const title = dialog.querySelector('.brand')
      const help = document.createElement('button')
      help.className = 'brand'
      help.innerHTML = title.innerHTML + icon('info')
      help.setAttribute('aria-label', 'How to use Prāṇātma')
      help.onclick = guide
      title.replaceWith(help)
    }
    if ($('closeDiscovery')) $('closeDiscovery').onclick = leave
    if (next === 'attune') {
      $('journeyBody').innerHTML = emblem() + '<h1 id="journeyTitle" aria-live="polite">Listening to your rhythm...</h1>'
    }
    else if (intro) welcomePage()
    else if (next === 'gallery') gallery()
    else if (next === 'reveal') reveal()
    else if (next === 'complete') closing()
    else question(Number(next.slice(-1)))
    if (!dialog.open) dialog.showModal()
    dialog.scrollTop = 0
    $('journeyTitle').tabIndex = -1
    $('journeyTitle').focus({ preventScroll: true })
  }
  function interrupt() {
    marker.cancel()
    marking = null
    if ($('ember')) {
      $('ember').classList.remove('kindled')
      $('mark').textContent = 'Tap to start instead'
      $('emberReport').textContent =
        'Touch and hold as you breathe out. Lift when your breath ends. There’s no target.'
    }
  }
  function begin(kind) {
    if (marking !== null) return
    marking = kind
    marker.begin(performance.now())
    if (settings.haptic) PranatmaFactory.pulse(window, 'step', settings.strength)
    $('ember').classList.add('kindled')
    $('emberReport').textContent = 'Breathe out gently. Let the next breath come on its own.'
    $('mark').textContent = kind === 'tap' ? 'Tap to finish' : 'Release when ready'
  }
  function release(kind) {
    if (marking !== kind) return
    const seconds = marker.finish(performance.now())
    interrupt()
    if (settings.haptic) PranatmaFactory.pulse(window, 'step', settings.strength)
    if (seconds !== null) {
      $('emberReport').textContent =
        'You marked ' + seconds.toFixed(1) + ' seconds. Let the next breath come naturally.'
      $('mark').textContent = 'Try another breath'
    }
  }
  function guide() {
    $('details').innerHTML =
      '<h2>My Path</h2><p>Build a habit. Follow one of 21 guided practices a day. Missed days cost nothing.</p><h2>Studio</h2><p>Set your own rhythm. Choose a technique by tapping its name or use the sliders to customise your counts.</p><h2>Explore</h2><p>Take a quick break or learn a technique. Switch practices anytime.</p><p>Every completed session goes to My Path → Journey. Only daily lessons and your first trial advance the path.</p>'
    modal('details', 'Find your way')
  }
  function welcomePage() {
    $('journeyBody').innerHTML = `
    <div><div class="kicker">Character discovery</div><h1 id="journeyTitle">Find your rhythm</h1>
    <p>My Path guides you for 21 days.<br>Studio is yours to customise.<br>Explore offers quick breaks.</p></div>
    <button id="ember" aria-label="Mark a natural exhale" aria-describedby="emberReport"><img src="${art('ember', '#ffbf68')}" alt="" draggable="false"></button>
    <div><p id="emberReport" role="status"></p>${button('mark', '', 'link')}</div>
    <div class="journey-actions">${button('find', 'Find my character ' + arrow, 'primary wide')}
     ${button('browse', 'Meet all six characters', 'link')}
     <button id="safetyInfo" class="fine">Wellness practice, not medical advice · Safety info ⓘ</button>
    </div>`
    $('safetyInfo').onclick = () => {
      $('details').innerHTML = '<p>' + wellnessNotice + '</p><p>' + caution + '</p>' + policyLink
      modal('details', 'Practice safely')
    }
    interrupt()
    const ember = $('ember')
    ember.onpointerdown = (e) => {
      if (!e.isPrimary || e.button !== 0 || marking !== null) return
      ember.setPointerCapture(e.pointerId)
      begin(e.pointerId)
    }
    ember.onpointerup = (e) => release(e.pointerId)
    ember.onpointercancel = ember.onlostpointercapture = (e) => {
      if (marking === e.pointerId) interrupt()
    }
    ember.oncontextmenu = (e) => e.preventDefault()
    $('mark').onclick = () => (marking === 'tap' ? release('tap') : begin('tap'))
    ember.onclick = (e) => {
      if (e.detail === 0) $('mark').click()
    }
    $('find').onclick = () => {
      answers = []
      manual = -1
      show('q0')
    }
    $('browse').onclick = () => {
      answers = []
      manual = -1
      show('gallery')
    }
  }
  function progress(i) {
    return (
      '<div class="steps" aria-hidden="true">' +
      prompts.slice(0,2).map((_, n) => '<i class="' + (n <= i ? 'lit' : '') + '"></i>').join('') +
      '</div>'
    )
  }
  function question(i) {
    const [title, choices] = prompts[i]
    const glyphs = [
      ['wind', 'down', 'wave', 'lotus'],
      ['moon', 'sun', 'home', 'lotus', 'stats', 'repeat'],
      ['wind', 'clock', 'clock', 'clock'],
      ['wave', 'lotus', 'info'],
    ]
    $('journeyBody').innerHTML = `
     <div>${progress(i)}<div class="kicker">${i === 3 ? 'Comfort' : 'Choice ' + (i+1) + ' of 2'}</div><h1 id="journeyTitle">${title}</h1>
     ${i === 2 ? '<p>Choose a time for your daily practice. Your first try is just three breaths.</p>' : ''}</div>
     <div class="answer-list">
     ${choices.map((line, j) => `<button data-answer="${j}" aria-pressed="${answers[i] === j}">${icon(glyphs[i][j])}<span>${line}</span>${arrow}</button>`).join('')}
     ${i === 3 ? '<label class="row"><span>Quiet practice<small>No sound or humming</small></span><input type="checkbox" id="quietChoice"></label><p class="safety">' + safe + ' Choose your own pace if unsure.</p>' : ''}</div>
     `
    if (i === 3) {
      $('quietChoice').checked = quiet
      $('quietChoice').onchange = () => {
        quiet = $('quietChoice').checked
      }
    }
    function answer(j) {
      answers[i] = j
      if (i === 0) return show('q1')
      if (i === 3) {
        selection = { ...selection, paced: j === 0, quiet }
        stack.pop()
        return show('reveal', false)
      }
      manual = -1
      selection = suggest([answers[0], j, 1, 0], manual, quiet)
      attune()
    }
    for (const el of dialog.querySelectorAll('[data-answer]'))
      el.onclick = () => answer(Number(el.dataset.answer))

  }
  function gallery() {
    $('journeyBody').innerHTML =
      `<div><div class="kicker">Six characters</div><h1 id="journeyTitle">Choose a direction</h1><p>Pick what you need today. You can always change.</p></div>
  <div class="collection">${characters.map((c, i) => `<button data-character="${i}">${photo(c)}<strong>${c.name}</strong><small>${c.title}</small><small><b class="ratio">${c.counts.join(' · ')}</b> ${prompts[1][1][i]}</small></button>`).join('')}</div>
  <div>${button('retake', 'Start discovery again', 'link')}</div>`
    for (const el of dialog.querySelectorAll('[data-character]'))
      el.onclick = () => {
        manual = Number(el.dataset.character)
        selection = suggest(answers, manual, quiet)
        Object.assign(selection, { minutes: pathChoice.character ? pathChoice.minutes : 5, paced: pathChoice.character ? pathChoice.paced : true })
        show('reveal')
      }
    $('retake').onclick = () => {
      clear()
      show('welcome')
    }
  }
  function reveal() {
    const c = characters.find((item) => item.id === selection.character)
    const weeks =
      selection.quiet && c.id === 'sentinel'
        ? ['Relax shoulders', 'Listen gently', 'Rest in quiet']
        : c.weeks
    const reason =
      selection.source === 'goal'
        ? 'You chose “' + prompts[1][1][answers[1]] + '”.'
        : selection.source === 'feeling'
          ? 'You noticed “' + prompts[0][1][answers[0]] + '”.'
          : selection.source === 'manual'
            ? 'You chose this character.'
            : ''
    const hint = hints[selection.prompt] || ''
    const [a, b] = c.counts
    const timing = selection.paced
      ? `${a}s in · ${b}s out · ${(a + b) * 3} sec`
      : 'Your own pace · Finish when ready'
    $('journeyBody').style.setProperty('--tone', c.color)
    $('journeyBody').innerHTML = `
    <div class="portrait-block"><div class="kicker">${c.title}</div>${photo(c)}
    <h1 id="journeyTitle">${c.name}</h1><p>${c.line}</p></div>
    <div class="invitation"><h2>${c.practice}</h2><p>${reason} ${hint ? hint + '.' : ''}</p><strong>${timing}</strong>
    ${button('changeComfort', 'Pace & sound', 'link')}
    <div class="journey-actions">${button('trial', 'Try three breaths ' + arrow, 'primary wide begin')}
    <div class="routes">${button('keepCharacter', 'Keep character')}${button('another', 'Choose another')}</div></div>
    <button class="link" id="previewWeeks">Preview your 21 days</button>
    </div>`
    $('previewWeeks').onclick = () => {
      $('details').innerHTML = `<p>${c.name} means ${c.meaning}. The six characters are original to Prāṇātma and take their names from yogic imagery.</p>
    <div class="weeks">${weeks.map((w, i) => '<span><small>Week ' + (i + 1) + '</small>' + w + '</span>').join('')}</div>
    <div class="preference">${selection.minutes} min daily · ${selection.quiet ? 'Quiet practice' : 'Optional sound'}</div>
`
      modal('details', 'Your 21 days')
    }
    $('changeComfort').onclick = () => {
      quiet = selection.quiet
      show('q3')
    }
    $('another').onclick = () => show('gallery')
    $('keepCharacter').onclick = () => {
      storePath(selection)
      save('hasSelectedCharacter', true)
      leave()
    }
    $('trial').onclick = () => {
      storePath(selection)
      save('hasSelectedCharacter', true)
      depart()
      start(c)
      $('toggle').focus()
    }
  }
  function returnToCard() {
    clear()
    selection = { ...pathChoice, source: 'saved' }
    show('reveal')
  }
  let earnedSpark = false
  function completed(earned) {
    earnedSpark = earned
    clear()
    selection = { ...pathChoice, source: 'saved' }
    stack = [{ screen: 'reveal', selection, manual: -1 }]
    show('complete')
  }
  function closing() {
    const c = characters.find((item) => item.id === pathChoice.character)
    $('journeyBody').innerHTML =
      `<div>${photo(c)}<div class="kicker">${earnedSpark ? 'Day 1 · Spark earned' : 'Three breaths complete'}</div>
    <h1 id="journeyTitle">Three breaths together</h1><p>Let your breath settle.</p></div>
    <div class="journey-actions">${button('keepPace', 'Keep this pace', 'primary wide')}${button('easier', 'Go easier · Use my own pace', 'link')}</div>`
    feedback($('journeyBody').querySelector('.journey-actions'))
    trail.offerShare($('journeyBody').querySelector('.journey-actions'))
    const close = () => leave(earnedSpark ? () => shelf.reveal(1, true) : undefined)
    $('keepPace').onclick = close
    $('easier').onclick = () => {
      storePath({ paced: false })
      close()
    }
  }
  function init() {
    $('identity').onclick = () => {
      const c = characters.find((c) => c.id === pathChoice.character)
      $('details').innerHTML =
        '<p>' +
        (c ? c.title + ' · ' + c.practice : 'Choose a character for a guided path.') +
        '</p><div class="menu"><button id="profileCharacter">' +
        (c ? 'View my character' : 'Find my character') +
        arrow + '</button><button id="profileHistory">Journey &amp; history' + arrow + '</button><button id="profileSettings">Settings' + arrow + '</button><button id="profileHelp">How to use Prāṇātma' + arrow + '</button></div>'
      modal('details', c?.name || 'Prāṇātma')
      $('profileCharacter').onclick = () => {
        sheet.close()
        open()
      }
      $('profileHistory').onclick = () => {
        sheet.close()
        changeTab('practice')
        selectPage($('showHistory'))
      }
      $('profileSettings').onclick = () => $('settings').click()
      $('profileHelp').onclick = guide
    }
    $('pathCard').onclick = () => {
      sheet.close()
      open()
    }
    dialog.oncancel = (e) => {
      e.preventDefault()
      back()
    }
    badge()
    function route() {
      if (session || sheet.open || !['#characters', '#discover'].includes(location.hash)) return false
      clear()
      show(location.hash === '#characters' ? 'gallery' : 'welcome')
      return true
    }
    window.addEventListener('hashchange', route)
    dialog.addEventListener('click', (event) => {
      if (!event.target.closest('[data-answer],[data-character],#find,#browse,#another,#keepCharacter')) return
      softTap()
      shimmer('tap')
    }, true)
    if (!route() && !pathChoice.character) {
      sheet.close()
      open()
    }
  }
  function pick() {
    clear()
    show('gallery')
  }
  return { init, badge, reset, back, interrupt, completed, returnToCard, pick, open }
})()
