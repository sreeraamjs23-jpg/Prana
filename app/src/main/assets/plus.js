'use strict'
// The deeper layer: a plan for one person, flows of several techniques, and patterns in someone's own history.
// Each has a part that is free for good. Everything is worked out on this phone.
const plus = (() => {
  const { flows, programme, patterns, standalone } = PranatmaFactory
  const KEY = 'programme', SHELF = 'flows'
  let mine = null, kept = []
  // The player calls this once its storage is ready.
  function load() {
    mine = programme.readProgramme(read(KEY, null))
    kept = flows.readFlows(read(SHELF, []))
  }
  const minutes = (n) => n + '\u00a0min'
  const arrow = () => icon('arrow')
  const safety = () => `<details class="precautions"><summary>Practice precautions ⓘ</summary><p class="note">${caution}</p></details>`
  const tray = (id, label, name, options, two) => `<h2>${label}</h2><div class="tray${two ? ' two' : ''}" id="${id}" role="group" aria-label="${label}">${options.map(([value, text]) => `<button data-${name}="${value}">${text}</button>`).join('')}</div>`
  const storePlan = (next) => {
    mine = next
    return save(KEY, next)
  }
  const storeFlows = (next) => {
    kept = flows.readFlows(next)
    return save(SHELF, kept)
  }

  // The plan
  const nextUp = () => mine && programme.nextSession(mine, historyLog, pathChoice.quiet)
  const planShut = () => !!mine && mine.done.length >= programme.FREE_SESSIONS && !shop.owned
  function entryOf(next) {
    const item = trail.describe(standalone.find((s) => s.id === next.practice))
    return { ...item, ...(next.pace ? { paces: [next.pace] } : {}), minutes: next.minutes, weekly: true, programme: true }
  }
  function beginPlan() {
    const next = nextUp()
    if (!next || trail.blocked()) return
    if (planShut()) return trail.offer('plan')
    const item = entryOf(next)
    sheet.close()
    trail.begin(item, { ...trail.preferencesFor(item), minutes: next.minutes, pace: 0 })
  }
  function plan() {
    if (trail.blocked()) return
    if (!mine) return choosePlan()
    const next = nextUp(), all = programme.total(mine), n = mine.done.length, goal = programme.goals[mine.goal]
    const today = programme.doneToday(mine, new Date())
    const dots = `<div class="skyline" role="img" aria-label="${n} of ${all} sessions done">${Array.from({ length: all }, (_, i) => `<i class="${i < n ? 'lit' : ''}"></i>`).join('')}</div>`
    if (!next) {
      $('details').innerHTML = `${trail.host('You came back ' + all + ' times. That was all you.')}${dots}<button class="primary wide" id="newPlan">Make another plan</button>`
    } else {
      const item = entryOf(next)
      const rhythm = pathChoice.paced && next.pace ? PranatmaFactory.timing(next.pace) + ' · ' : ''
      $('details').innerHTML = `<p class="strand">Session ${next.number} of ${all} · Week ${next.week} of ${mine.weeks}</p>${dots}
      <div class="gift"><h2>${item.title}</h2><p>${rhythm}${minutes(next.minutes)}</p></div><p>${next.why}</p>
      ${today ? '<p class="note">You have practised today, so this one waits for tomorrow. Explore is open if you want more.</p>' : `<button class="primary wide begin" id="beginPlan">${planShut() ? 'Continue with Plus' : icon('play') + 'Begin'}</button>`}
      ${!shop.owned && !planShut() ? `<p class="note">The first ${programme.FREE_SESSIONS} sessions are free. The rest come with Plus.</p>` : ''}
      <details class="tweaks"><summary>How to practise</summary><p class="note">${item.prompt}</p></details>${safety()}
      <div class="path-links"><button id="newPlan">Change my plan</button></div>`
      if ($('beginPlan')) $('beginPlan').onclick = beginPlan
    }
    $('newPlan').onclick = choosePlan
    modal('details', goal.name)
  }
  function choosePlan() {
    if (trail.blocked()) return
    const choice = mine ? { goal: mine.goal, minutes: mine.minutes, days: mine.days, weeks: mine.weeks } : { goal: '', minutes: 10, days: 5, weeks: 4 }
    const running = mine && mine.done.length && nextUp()
    $('details').innerHTML = `<p>A few weeks shaped around you. It starts easy, and it listens when you say how a practice felt.</p>
    ${tray('planGoal', 'I would like', 'goal', Object.entries(programme.goals).map(([id, g]) => [id, g.name]), true)}
    ${tray('planMinutes', 'Minutes each time', 'minutes', programme.LENGTHS.map((n) => [n, n]))}
    ${tray('planDays', 'Days a week', 'days', programme.DAYS.map((n) => [n, n]))}
    ${tray('planWeeks', 'For', 'weeks', programme.WEEKS.map((n) => [n, n + ' weeks']))}
    <p id="planSum" role="status"></p><button class="primary wide" id="makePlan">Make my plan</button>
    <p class="note">${running ? 'This takes the place of your current plan. Your history stays. ' : ''}No breath holds. Missed days cost nothing.</p>`
    const names = ['goal', 'minutes', 'days', 'weeks']
    const mark = () => {
      for (const name of names)
        for (const b of $('details').querySelectorAll(`[data-${name}]`)) b.setAttribute('aria-pressed', b.dataset[name] === String(choice[name]))
      $('makePlan').disabled = !choice.goal
      content('planSum', choice.goal ? programme.goals[choice.goal].line + ' ' + choice.days * choice.weeks + ' sessions in all.' : 'Choose what you would like first.')
    }
    for (const name of names)
      for (const b of $('details').querySelectorAll(`[data-${name}]`))
        b.onclick = () => {
          choice[name] = name === 'goal' ? b.dataset[name] : Number(b.dataset[name])
          mark()
        }
    mark()
    $('makePlan').onclick = () => {
      storePlan(programme.makeProgramme(choice, historyLog, !!pathChoice.start || settings.gentle, new Date()))
      plan()
    }
    modal('details', 'A plan for you')
  }
  /** The line under "Practice complete". The session is already in the history. */
  function finished() {
    if (!mine || !historyLog[0]) return 'A moment for yourself.'
    const before = mine.done.length
    storePlan(programme.recordSession(mine, historyLog[0].time))
    const all = programme.total(mine), n = mine.done.length
    return n === all && n > before ? 'Your plan is complete. All ' + all + ' sessions.' : n > before ? 'Session ' + n + ' of ' + all + ' done. How it felt shapes the next one.' : 'Your plan is already up to date today.'
  }

  // Flows
  const own = (flow) => kept.some((f) => f.key === flow.key)
  const flowShut = (flow) => !shop.owned && (!own(flow) || kept.indexOf(kept.find((f) => f.key === flow.key)) >= flows.FREE_FLOWS || flows.minutesOf(flow.steps) > flows.FREE_MINUTES)
  const contents = (steps) => steps.map((s) => flows.stepName(s.practice)).join(', ')
  function beginFlow(flow, steps = flow.steps) {
    if (trail.blocked()) return
    const item = { id: 'flow', title: flow.name, steps, minutes: flows.minutesOf(steps), symbol: 'vessel', mode: 'natural', prompt: contents(steps) + '. Change your hands in the short rests. Return to your own breath whenever you wish.' }
    sheet.close()
    trail.begin(item, { ...trail.preferencesFor(item) })
  }
  function flowPage() {
    if (trail.blocked()) return
    const row = (flow, line, i) => `<button class="library-item" data-flow="${i}"><span></span><span class="duration">${minutes(flows.minutesOf(flow.steps))}</span>${arrow()}</button>`
    const all = [...kept, ...flows.made]
    const full = kept.length >= (shop.owned ? flows.FLOWS_MAX : flows.FREE_FLOWS)
    $('details').innerHTML = `<p>Join a few techniques into one session, with a short rest at each change.</p>
    <h2>Yours</h2>${kept.map((f, i) => row(f, '', i)).join('') || '<p class="note">Nothing here yet.</p>'}
    <button class="chip wide" id="newFlow">Make a flow</button>
    <h2>Ready to play</h2>${flows.made.map((f, i) => row(f, f.line, kept.length + i)).join('')}
    ${shop.owned ? '' : `<p class="note">One flow of your own, up to ${flows.FREE_MINUTES} minutes, is free. Plus opens longer ones, and up to ${flows.FLOWS_MAX} of your own.</p>`}`
    for (const b of $('details').querySelectorAll('[data-flow]')) {
      const flow = all[Number(b.dataset.flow)], label = b.firstElementChild
      // A name someone typed is only ever written as text.
      label.textContent = flow.name
      const small = document.createElement('small')
      small.textContent = flow.line || contents(flow.steps)
      label.append(small)
      b.onclick = () => aboutFlow(flow)
    }
    $('newFlow').onclick = () => full ? shop.owned ? announce('That is the most you can keep. Remove one first.') : trail.offer('flows') : editFlow(null)
    modal('details', 'Flows')
  }
  function aboutFlow(flow) {
    const locked = flowShut(flow), ours = own(flow)
    const steps = flow.steps.map(({ practice, minutes: n }) => `<div class="row"><span>${flows.stepName(practice)}<small>${practice === 'minute' ? 'At your own pace' : standalone.find((s) => s.id === practice).prompt.split('.')[0]}</small></span><span>${minutes(n)}</span></div>`).join('')
    $('details').innerHTML = `${flow.line ? `<p>${flow.line}</p>` : ''}<div class="panel">${steps}</div>
    <button class="primary wide begin" id="playFlow">${locked ? 'Open with Plus' : icon('play') + 'Begin · ' + minutes(flows.minutesOf(flow.steps))}</button>
    ${ours ? '<button class="chip wide" id="changeFlow">Change this flow</button>' : `<button class="chip wide" id="tasteFlow">Try it short · ${minutes(flow.steps.length)}</button>`}
    <details class="tweaks"><summary>How to practise each one</summary>${flow.steps.map(({ practice }) => `<p class="note"><b>${flows.stepName(practice)}</b> ${standalone.find((s) => s.id === practice).prompt}</p>`).join('')}</details>${safety()}`
    $('playFlow').onclick = () => locked ? trail.offer('flows') : beginFlow(flow)
    if ($('tasteFlow')) $('tasteFlow').onclick = () => beginFlow(flow, flows.taste(flow.steps))
    if ($('changeFlow')) $('changeFlow').onclick = () => editFlow(flow)
    modal('details', flow.name)
  }
  function editFlow(flow) {
    const steps = flow ? flow.steps.map((s) => ({ ...s })) : [{ practice: 'long-exhale', minutes: 3 }, { practice: 'bhramari', minutes: 2 }]
    const most = shop.owned ? flows.MINUTES_MAX : flows.FREE_MINUTES
    $('details').innerHTML = `<label class="field">Name<input id="flowName" maxlength="40" autocomplete="off" placeholder="After work"></label>
    <div id="flowSteps"></div><button class="chip wide" id="addStep">Add a technique</button>
    <p id="flowSum" role="status"></p><button class="primary wide" id="saveFlow">Save</button>
    ${flow ? '<button class="link" id="dropFlow">Remove this flow</button>' : ''}<p class="note">No breath holds here, so a long session stays easy.</p>`
    $('flowName').value = flow?.name || ''
    const sum = () => {
      const n = flows.minutesOf(steps)
      content('flowSum', n > most ? (shop.owned ? 'Keep it to ' + most + ' minutes in all.' : minutes(n) + '. Up to ' + most + ' minutes is free. Longer flows come with Plus.') : minutes(n) + ' in all')
      $('saveFlow').disabled = n > most
      $('addStep').hidden = steps.length >= flows.STEPS_MAX
    }
    const draw = () => {
      $('flowSteps').innerHTML = steps.map((s, i) => `<div class="panel"><label class="row"><span>${i + 1}. Technique</span><select data-part="practice" data-at="${i}">${flows.flowable.map((t) => `<option value="${t.id}"${t.id === s.practice ? ' selected' : ''}>${flows.stepName(t.id)}</option>`).join('')}</select></label>
      <label class="row"><span>Length</span><select data-part="minutes" data-at="${i}">${[1, 2, 3, 5, 7, 10, 15, 20, 30].map((n) => `<option value="${n}"${n === s.minutes ? ' selected' : ''}>${minutes(n)}</option>`).join('')}</select></label>
      ${steps.length > 1 ? `<button class="link" data-drop="${i}" aria-label="Remove technique ${i + 1}">Remove</button>` : ''}</div>`).join('')
      for (const el of $('flowSteps').querySelectorAll('select'))
        el.onchange = () => {
          steps[el.dataset.at][el.dataset.part] = el.dataset.part === 'minutes' ? Number(el.value) : el.value
          sum()
        }
      for (const b of $('flowSteps').querySelectorAll('[data-drop]'))
        b.onclick = () => {
          steps.splice(Number(b.dataset.drop), 1)
          draw()
        }
      sum()
    }
    draw()
    $('addStep').onclick = () => {
      steps.push({ practice: 'resonance', minutes: 2 })
      draw()
    }
    $('saveFlow').onclick = () => {
      const made = { key: flow?.key || newKey(), name: cleanName($('flowName').value) || 'My flow', steps }
      if (!storeFlows(flow ? kept.map((f) => (f.key === flow.key ? made : f)) : [...kept, made])) announce('This phone couldn’t save it. It stays until you close the app.')
      aboutFlow(made)
    }
    if ($('dropFlow')) $('dropFlow').onclick = () => {
      storeFlows(kept.filter((f) => f.key !== flow.key))
      flowPage()
    }
    modal('details', flow ? 'Change this flow' : 'Make a flow')
  }

  // Patterns
  const nameOf = (r) => r.day || r.character ? 'a path lesson' : r.practice === 'flow' ? 'a flow' : trail.technique(r)
  function patternPage() {
    const p = patterns.patterns(historyLog, new Date(), nameOf)
    const bars = (rows, most) => rows.map(([name, value, share]) => `<div class="bar"><span>${name}</span><b>${value}</b><svg viewBox="0 0 100 8" preserveAspectRatio="none" aria-hidden="true"><rect width="${(share / most) * 100}" height="8"/></svg></div>`).join('')
    const list = (title, rows) => rows.length ? `<h2>${title}</h2>` + bars(rows.map((f) => [f.name[0].toUpperCase() + f.name.slice(1), f.calm + ' of ' + f.of, f.calm / f.of]), 1) : ''
    const [first, ...others] = p.findings
    const lead = first ? patterns.say(first)
      : p.needed ? 'Tell me how you feel after ' + (p.needed === 1 ? 'one more practice' : p.needed + ' more practices') + ', and patterns begin to show.'
      : 'Nothing stands out yet. That is an honest answer too.'
    const months = p.months.map((m) => [m.date.toLocaleDateString(undefined, { month: 'long', year: 'numeric' }), m.sessions ? PranatmaFactory.duration(m.seconds) : '–', m.seconds])
    const open = shop.owned
    $('details').innerHTML = `<div class="gift"><h2>${lead}</h2></div>
    ${open ? others.map((f) => `<p>${patterns.say(f)}</p>`).join('') + list('Calmer after', p.practice) + list('Calmer by time of day', p.time) + list('Calmer by length', p.length) + '<h2>Your last 12 months</h2>' + bars(months, Math.max(1, ...p.months.map((m) => m.seconds)))
      : `<p>${others.length ? 'There ' + (others.length === 1 ? 'is one more pattern' : 'are ' + others.length + ' more patterns') + ' in your history.' : 'Plus adds more as your history grows.'} See what suits you by practice, time of day and length, and your last 12 months.</p><button class="primary wide" id="morePatterns">See what Plus includes</button>`}
    <p class="note">🔒 Counted on this phone from your own answers. A pattern is a hint, not proof of cause, and not medical advice.</p>`
    if ($('morePatterns')) $('morePatterns').onclick = () => trail.offer('patterns')
    modal('details', 'Your patterns')
  }

  const status = () => {
    if (!mine) return 'A few weeks, shaped by how it feels'
    const all = programme.total(mine), n = mine.done.length
    return programme.goals[mine.goal].name + ' · ' + (n === all ? 'Complete' : n + ' of ' + all)
  }
  /** Two doors in Explore. */
  const doors = () => `<button id="myPlan"><span>${mine ? 'Your plan' : 'A plan for you'}<small>${status()}</small></span>${arrow()}</button><button id="myFlows"><span>Flows<small>Several techniques, one long session</small></span>${arrow()}</button>`
  function wire() {
    if ($('myPlan')) $('myPlan').onclick = plan
    if ($('myFlows')) $('myFlows').onclick = flowPage
  }
  function forget() {
    mine = null
    kept = []
  }
  return { load, plan, flowPage, patternPage, doors, wire, finished, forget, KEYS: [KEY, SHELF] }
})()
