'use strict'
// Discovery owns transient answers. Only an explicit choice commits a profile.
const journey = (() => {
  const { art, matched, grown, characters, suggest } = PranatmaFactory
  const dialog = document.getElementById('discovery')
  // Whole sentences, in the words a person would say aloud.
  const feelings = ['I feel stressed', 'I feel tired', 'My mind won’t stop', 'Everything feels heavy']
  const felt = ['You feel stressed', 'You feel tired', 'Your mind won’t stop', 'Everything feels heavy']
  const goals = ['Relax before sleep', 'Feel fresh', 'Focus better', 'Feel calm', 'Feel strong and steady', 'Make breathing a habit']
  const hints = ['Drop your shoulders', 'Sit tall', 'Just follow the light', 'Put it down for a while']
  let answers = [],
    manual = -1,
    quiet = false,
    stack = [],
    screen = '',
    marking = null,
    taps = [],
    // The first breath someone takes here, as three lengths in seconds. It never leaves this page.
    natural = null,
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
    natural = null
    screen = ''
    quiet = pathChoice.quiet
  }
  function reset() {
    clear()
    bed.host(null)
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
        : 'Six characters, and one that feels like you') +
      '</small></span>' +
      arrow
  }
  function leave(next) {
    if (!pathChoice.character) return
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
  // The two choices meet and become the character. It takes as long as it takes to see.
  function attune() {
    if (reduced()) return show('reveal')
    const token = ++transition
    const start = performance.now()
    show('attune')
    shimmer('rise')
    function frame(now) {
      if (screen !== 'attune' || token !== transition || !dialog.open) return
      if (now - start >= 650) {
        if (!document.hidden) softTap(true)
        return show('reveal', false)
      }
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
    dialog.innerHTML = `<div class="journey-shell"><div class="journey-bar">${aside}${pathChoice.character && next !== 'complete' ? button('closeDiscovery', 'Close') : intro ? button('comeBack', 'Been here?') : ''}${pathChoice.character ? '' : button('soundHere', '', 'round')}</div><div id="journeyBody" class="scene ${next}"></div></div>`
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
    if ($('soundHere')) {
      soundHere()
      $('soundHere').onclick = () => {
        $('audio').click()
        soundHere()
      }
    }
    if ($('comeBack')) $('comeBack').onclick = () => trail.openCopy()
    if ($('closeDiscovery')) $('closeDiscovery').onclick = leave
    if (next === 'attune') {
      const c = characters.find((item) => item.id === selection.character)
      $('journeyBody').innerHTML = `<div class="blend" aria-hidden="true"><span>${feelings[answers[0]]}</span><span>${goals[answers[1]]}</span></div>${photo(c)}<h1 id="journeyTitle">${c.name}</h1><strong class="ratio">${c.counts.join(' · ')}</strong>`
    }
    else if (intro) welcomePage()
    else if (next === 'gallery') gallery()
    else if (next === 'reveal') reveal()
    else if (next === 'complete') closing()
    else if (next === 'match') matching()
    else if (next === 'comfort') comfort()
    else asking()
    if (!dialog.open) dialog.showModal()
    dialog.scrollTop = 0
    $('journeyTitle').tabIndex = -1
    $('journeyTitle').focus({ preventScroll: true })
  }
  function soundHere() {
    $('soundHere').innerHTML = icon(sounding() ? 'speaker' : 'silent')
    $('soundHere').setAttribute('aria-label', sounding() ? 'Mute sound' : 'Turn sound on')
  }
  function interrupt() {
    const begun = taps.length
    marking = null
    taps = []
    if ($('mark') || begun && $('who')) coach()
    if (begun) bed.breathe(4, 2)
  }
  // The room answers someone's touch before it asks them anything.
  function invite(character = '') {
    if (!pathChoice.character) bed.host(character)
  }
  const steps = ['Hold as you breathe in', 'Let go as you breathe out', 'Hold as you breathe in again', 'Let go, and you’re done']
  function coach(text) {
    const n = taps.length
    $('ember').classList.toggle('kindled', n % 2 === 1)
    if ($('who')) {
      dialog.querySelector('.greet').classList.toggle('drawn', n % 2 === 1)
      dialog.querySelector('.greet').classList.toggle('held', n > 0)
      $('who').removeAttribute('aria-hidden')
      return content('who', text || steps[n])
    }
    content('emberReport', text || steps[n])
    content('mark', ['Or tap as you breathe in', 'Tap as you breathe out', 'Tap as you breathe in', 'Tap to finish'][n])
  }
  // Press, release, press, release: two breaths in and the one out between them.
  function beat(kind) {
    if (marking !== null && marking !== kind) return
    marking = kind
    taps.push(performance.now())
    if (settings.haptic) PranatmaFactory.pulse(window, 'step', settings.strength)
    if ($('who')) {
      invite()
      const n = taps.length
      if (n < 4) {
        bed.breathe(n % 2 ? 0 : 2, 4)
        // The voice walks beside the first breath, and only the first.
        if (settings.voice !== 'off') say(['voice/inhale_1.opus', 'voice/exhale_1.opus', 'voice/inhale_2.opus'][n - 1])
        return coach()
      }
      const lengths = taps.slice(1).map((t, i) => (t - taps[i]) / 1000)
      marking = null
      taps = []
      if (!matched(characters[0], lengths)) return coach('That was very quick. Try once more, as slowly as you like.')
      natural = lengths
      bed.breathe(2, 5)
      shimmer('rise')
      return show('questions')
    }
    if (taps.length < 4) return coach()
    const c = characters.find((item) => item.id === selection.character)
    const start = matched(c, taps.slice(1).map((t, i) => (t - taps[i]) / 1000))
    marking = null
    taps = []
    if (!start) return coach('That was very quick. Try once more, as slowly as you like.')
    selection = { ...selection, start: start.join() === c.counts.join() ? null : start, met: true }
    stack.pop()
    show('reveal', false)
  }
  function lift(kind) {
    if (marking === kind && taps.length % 2) beat(kind)
  }
  function matching() {
    $('journeyBody').className = 'scene welcome match'
    $('journeyBody').innerHTML = `
    <div><h1 id="journeyTitle">Breathe as you are</h1><p>Two breaths are enough. Your first rhythm will start near your own pace.</p></div>
    <button id="ember" aria-label="Hold while you breathe in, let go while you breathe out" aria-describedby="emberReport"><img src="${art('ember', '#ffbf68')}" alt="" draggable="false"></button>
    <div><p id="emberReport" role="status"></p>${button('mark', '', 'link')}</div>
    <p class="fine">Only your starting counts are kept. No microphone is used.</p>`
    interrupt()
    hold()
    $('mark').onclick = () => beat('tap')
  }
  function hold() {
    const ember = $('ember')
    // A finger can lift and land with a new id, so every primary touch counts as the same hand.
    ember.onpointerdown = (e) => {
      if (!e.isPrimary || e.button !== 0 || taps.length % 2) return
      ember.setPointerCapture(e.pointerId)
      beat('hand')
    }
    ember.onpointerup = (e) => e.isPrimary && lift('hand')
    ember.onpointercancel = (e) => e.isPrimary && marking === 'hand' && interrupt()
    ember.oncontextmenu = (e) => e.preventDefault()
    // A keyboard or a screen reader taps at each turn instead of holding.
    ember.onclick = (e) => e.detail === 0 && beat('tap')
  }
  function guide() {
    $('details').innerHTML =
      '<h2>My Path</h2><p>One small practice a day, for 21 days. If you miss one, nothing is lost.</p><h2>My Rhythm</h2><p>Make a rhythm of your own. Tap a name to choose a technique, or slide the counts until they feel right.</p><h2>Explore</h2><p>Take a quick break, or learn something new. Change your mind anytime.</p><p>Every completed session goes to My Path → Journey. Only daily lessons and your first trial advance the path.</p>'
    modal('details', 'Find your way')
  }
  function welcomePage() {
    $('journeyBody').className = 'scene welcome greet'
    $('journeyBody').innerHTML = `
    <div><h1 id="journeyTitle">Come, take a slow breath</h1>
    <p>Hold the light as you breathe in. Let go as you breathe out.</p></div>
    <div class="guides"><div class="ring" role="group" aria-label="Six characters">${characters.map((c, i) => `<button data-character="${i}" aria-label="${c.name}. ${goals[i]}" style="--i:${i};--x:${Math.sin(i * Math.PI / 3).toFixed(3)};--y:${(-Math.cos(i * Math.PI / 3)).toFixed(3)};--glow:${c.color}">${photo(c)}</button>`).join('')}</div>
    <button id="ember" aria-label="Hold while you breathe in, let go while you breathe out" aria-describedby="who"><img src="${art('ember', '#ffbf68')}" alt="" draggable="false"></button></div>
    <p id="who" role="status" aria-hidden="true">Touch the light. It moves with you.</p>
    <div class="journey-actions">${button('find', 'Find my rhythm ' + arrow, 'primary wide begin')}
     <div class="routes">${button('browse', 'Choose a character')}${button('breatheNow', 'Just breathe')}</div>
     <p class="trust">No account · First 21 days free · Stop anytime</p>
     <button id="safetyInfo" class="fine">Wellness practice, not medical advice · Safety info ⓘ</button>
    </div>`
    $('safetyInfo').onclick = () => {
      $('details').innerHTML = '<p>' + wellnessNotice + '</p><p>' + caution + '</p>' + policyLink
      modal('details', 'Practice safely')
    }
    // One guide steps forward with each breath of light. The animation itself keeps the time.
    const guides = [...dialog.querySelectorAll('.ring button')]
    let turn = -1
    const forward = () => {
      if (taps.length || natural) return
      guides[turn]?.classList.remove('forward')
      turn = (turn + 1) % guides.length
      guides[turn].classList.add('forward')
      $('who').innerHTML = `<b>${characters[turn].name}</b> · ${goals[turn]}`
    }
    guides[guides.length - 1].onanimationend = (e) => turn < 0 && e.animationName === 'emerge' && forward()
    $('ember').firstElementChild.onanimationiteration = () => turn >= 0 && forward()
    hold()
    for (const el of guides) el.onclick = () => meet(Number(el.dataset.character))
    $('find').onclick = () => {
      answers = []
      manual = -1
      show('questions')
    }
    $('browse').onclick = () => {
      answers = []
      manual = -1
      show('gallery')
    }
    $('breatheNow').onclick = () => {
      depart()
      trail.beginNow('calm')
    }
  }
  function asking() {
    const glyphs = [['wave', 'moon', 'wind', 'down'], ['moon', 'sun', 'home', 'lotus', 'stats', 'repeat']]
    const group = (i, choices) => `<div class="answer-list" role="group" aria-labelledby="ask${i}">${choices.map((line, j) => `<button data-${i ? 'goal' : 'answer'}="${j}" aria-pressed="false">${icon(glyphs[i][j])}<span>${line}</span></button>`).join('')}</div>`
    $('journeyBody').innerHTML = `
     <div><h1 id="journeyTitle">${natural ? 'That was all you' : 'How are you today?'}</h1><p>${natural ? 'Your first counts will start near that. Now tap one from each.' : 'Tap one from each. We’ll choose your first breath.'}</p></div>
     <div><h2 id="ask0">Right now</h2>${group(0, feelings)}</div>
     <div><h2 id="ask1">I want to</h2>${group(1, goals)}</div>`
    const mark = () => {
      for (const [i, name] of ['answer', 'goal'].entries())
        for (const el of dialog.querySelectorAll(`[data-${name}]`)) el.setAttribute('aria-pressed', answers[i] === Number(el.dataset[name]))
    }
    const choose = (i, j) => {
      answers[i] = j
      mark()
      if (answers[0] === undefined || answers[1] === undefined) return
      manual = -1
      selection = fitted(suggest([answers[0], answers[1], 0, 0], manual, quiet))
      invite(selection.character)
      attune()
    }
    for (const el of dialog.querySelectorAll('[data-answer]')) el.onclick = () => choose(0, Number(el.dataset.answer))
    for (const el of dialog.querySelectorAll('[data-goal]')) el.onclick = () => choose(1, Number(el.dataset.goal))
    mark()
  }
  function comfort() {
    const row = (id, name, detail) => `<label class="row"><span>${name}<small>${detail}</small></span><input type="checkbox" id="${id}"></label>`
    $('journeyBody').innerHTML = `
     <div><h1 id="journeyTitle">What feels comfortable?</h1><p class="safety">${safe} Choose your own pace if unsure.</p></div>
     <div class="answer-list">
     ${['Follow easy counts', 'Use my own pace'].map((line, j) => `<button data-pace="${j}" aria-pressed="${selection.paced === !j}">${icon(['wave', 'lotus'][j])}<span>${line}</span>${arrow}</button>`).join('')}
     ${row('quietChoice', 'Quiet practice', 'No sound or humming')}${row('gentleChoice', 'Hold-free gentle mode', 'No breath holds anywhere in the app')}</div>`
    $('quietChoice').checked = quiet
    $('quietChoice').onchange = () => { quiet = $('quietChoice').checked }
    $('gentleChoice').checked = settings.holdFree
    $('gentleChoice').onchange = () => {
      settings.holdFree = $('gentleChoice').checked
      save('preferences', settings)
      refreshSettings()
    }
    for (const el of dialog.querySelectorAll('[data-pace]'))
      el.onclick = () => {
        selection = { ...selection, paced: el.dataset.pace === '0', quiet }
        stack.pop()
        show('reveal', false)
      }
  }
  // The breath someone already took shapes their first counts.
  function fitted(choice) {
    const c = natural && characters.find((item) => item.id === choice.character)
    if (!c) return choice
    const start = matched(c, natural)
    return { ...choice, start: start.join() === c.counts.join() ? null : start, met: true }
  }
  function meet(index) {
    manual = index
    selection = fitted(suggest(answers, manual, quiet))
    invite(selection.character)
    Object.assign(selection, { minutes: pathChoice.character ? pathChoice.minutes : 1, paced: pathChoice.character ? pathChoice.paced : true })
    show('reveal')
  }
  function gallery() {
    $('journeyBody').innerHTML =
      `<div><div class="kicker">Six characters</div><h1 id="journeyTitle">Choose a direction</h1><p>Pick the one that feels like you today. You can always change.</p></div>
  <div class="collection">${characters.map((c, i) => `<button data-character="${i}">${photo(c)}<strong>${c.name}</strong><small>${c.title}</small><small><b class="ratio">${c.counts.join(' · ')}</b> ${goals[i]}</small></button>`).join('')}</div>
  <div>${button('retake', 'Start discovery again', 'link')}</div>`
    for (const el of dialog.querySelectorAll('[data-character]'))
      el.onclick = () => meet(Number(el.dataset.character))
    $('retake').onclick = () => {
      clear()
      show('welcome')
    }
  }
  let greeted = ''
  function reveal() {
    const c = characters.find((item) => item.id === selection.character)
    const weeks =
      selection.quiet && c.id === 'sentinel'
        ? ['Set it all down', 'Listen gently', 'Rest in quiet']
        : c.weeks
    const reason =
      selection.source === 'goal'
        ? `${felt[answers[0]]}, and you want to ${goals[answers[1]].toLowerCase()}.`
        : selection.source === 'manual'
          ? 'You chose this character.'
          : ''
    const hint = hints[selection.prompt] || ''
    // Someone further along their first cycle has already grown past the start.
    const [a, b] = pathChoice.completed.length ? c.counts : grown(c, selection.start, pathChoice.character === c.id ? pathChoice.lessons.length + 1 : 1)
    const eased = a !== c.counts[0] || b !== c.counts[1]
    const timing = selection.paced
      ? `${a}s in · ${b}s out · ${(a + b) * 3} sec`
      : 'Your own pace · Finish when ready'
    const fit = !selection.paced ? '' : eased ? `Near your own pace. Grows to ${c.counts.join(' · ')} in a week.` : selection.met ? 'Your own breath already fits this rhythm.' : ''
    $('journeyBody').style.setProperty('--tone', c.color)
    // Each guide greets a newcomer in its own words, once.
    if (!pathChoice.character && greeted !== c.id && settings.voice !== 'off') {
      greeted = c.id
      const mine = selection
      setTimeout(() => dialog.open && screen === 'reveal' && selection === mine && say(`voice/open_${c.id}.opus`), 500)
    }
    $('journeyBody').innerHTML = `
    <div class="portrait-block"><div class="kicker">${c.title}</div>${photo(c)}
    <h1 id="journeyTitle">${c.name}</h1><p>${c.line}</p></div>
    <div class="invitation"><h2>${c.practice}</h2><p>${fit || reason + ' ' + (hint ? hint + '.' : '')}</p><strong>${timing}</strong>
    <div class="routes">${selection.paced ? button('matchBreath', 'Match my breath') : ''}${button('changeComfort', 'Pace & comfort')}</div>
    <div class="journey-actions">${button('trial', 'Take 3 breaths ' + arrow, 'primary wide begin')}
    <div class="routes">${button('keepCharacter', 'Enter app')}${button('another', 'Choose another')}</div></div>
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
      show('comfort')
    }
    if ($('matchBreath')) $('matchBreath').onclick = () => show('match')
    $('another').onclick = () => show('gallery')
    const keep = () => storePath({ start: null, ...selection })
    $('keepCharacter').onclick = () => {
      keep()
      save('hasSelectedCharacter', true)
      leave()
    }
    $('trial').onclick = () => {
      keep()
      save('hasSelectedCharacter', true)
      depart()
      start({ ...c, counts: [a, b] })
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
      `<div>${photo(c)}<div class="kicker">${earnedSpark ? 'Your Spark is lit' : 'Three breaths complete'}</div>
    <h1 id="journeyTitle">Three breaths together</h1><p>Let your breath settle.</p></div>
    <div class="journey-actions">${earnedSpark ? button('beginDay', 'Begin day 1 · ' + pathChoice.minutes + ' min', 'primary wide begin') + button('keepPace', 'Later today', 'chip wide') : button('keepPace', 'Keep this pace', 'primary wide')}${button('easier', 'Go easier · Use my own pace', 'link')}</div>`
    feedback($('journeyBody').querySelector('.journey-actions'))
    const close = () => leave()
    if (earnedSpark) $('beginDay').onclick = () => leave(() => trail.beginNow('today'))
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
      if (!event.target.closest('[data-answer],[data-goal],[data-pace],[data-character],#find,#browse,#another,#keepCharacter')) return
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
