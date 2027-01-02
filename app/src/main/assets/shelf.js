'use strict'
// The course ledger survives repeats. Neither journal entries nor streaks determine awards.
const shelf = (() => {
  const shields = [
    ['First Light', 'You began. That is the hardest breath.'],
    ['Still Water', 'You came back. That means something.'],
    ['Mountain', 'Three quiet days, steady as a hill.'],
    ['Crescent', 'Even a small light changes a dark room.'],
    ['Seed', 'Something small has started growing here.'],
    ['North Star', 'You found your way back again.'],
    ['Lotus', 'Seven days. This is starting to feel like yours.'],
    ['Horizon', 'A new stretch of road, at your own pace.'],
    ['Ripple', 'Nine small pauses, still spreading outward.'],
    ['Summit', 'Ten days up. Stop and enjoy the view.'],
    ['Moonrise', 'Past halfway, in your own sweet time.'],
    ['Banyan', 'Twelve days. Your practice has roots now.'],
    ['Compass', 'You know which way is calm.'],
    ['Water Lily', 'Fourteen days. Let yourself feel proud.'],
    ['Sunburst', 'The last stretch begins, bright and unhurried.'],
    ['Ocean', 'Sixteen days deep, and still breathing easy.'],
    ['Himalaya', 'Look back. See how far you have walked.'],
    ['Eclipse', 'Even on the dim days, you came.'],
    ['Bodhi', 'Nineteen quiet sittings under your own tree.'],
    ['Polaris', 'One more day, and the sky is full.'],
    ['Golden Bloom', 'Twenty-one days. All of this is yours.'],
  ]
  const cup = 'The Constellation Cup'
  const { earned, paths, pathOf, cycleOf, medal, cup: chalice, picture } = PranatmaFactory
  const days = shields.map((_, i) => i + 1)
  const here = () => pathChoice.path
  // Every path has 21 shields and a cup of its own.
  const shield = (day, path) => pathOf(path)?.days[day - 1].slice(4) || shields[day - 1]
  const count = (path = here()) => days.filter((day) => earned(pathChoice, day, path)).length
  // Laurel, then gems, then a halo, for each time a shield is earned again.
  const crown = (day, path = here()) => Math.min(3, Math.max(0, earned(pathChoice, day, path) - 1))
  const motifs = [
    'M64 116H136 M75 115A25 25 0 0 1 125 115 M100 68V79 M69 81L77 89 M131 81L123 89 M82 129H118',
    'M60 85Q80 72 100 85T140 85 M60 101Q80 88 100 101T140 101 M65 117Q83 104 100 117T135 117',
    'M54 122L81 84 90 96 107 67 147 122Z M90 96L103 90 111 98 121 87 M90 96L75 122',
    'M110 65A33 33 0 1 0 135 111A34 34 0 0 1 110 65Z M124 72V91 M115 81H133',
    'M100 132V100Q100 68 137 68Q137 101 100 100 M100 115Q65 115 65 84Q100 84 100 115 M78 132H122',
    'M100 59L109 91 140 100 109 109 100 141 91 109 60 100 91 91Z M75 75L85 85 M115 115L125 125 M75 125L85 115 M115 85L125 75',
    'M100 125Q68 99 100 65Q132 99 100 125Z M100 125Q63 127 61 89Q87 89 100 125Q113 89 139 89Q137 127 100 125 M80 133H120',
  ]
  // The colours of the glass on the first path. Every other path brings its own.
  const glass = ['#8a2f16', '#12567a', '#54309a']
  // One tier for each week. The names match the stages of the path.
  const tiers = [['Spark', 'Bronze', 'bronze'], ['Flame', 'Silver', 'silver'], ['Radiant', 'Gold', 'gold']]
  const tierOf = (day) => day ? Math.floor((day-1)/7) : 2
  // Drawn once, then kept. A full shelf is 21 small pictures.
  const made = new Map()
  function art(day, level = 0, ghost = false, path = here(), small = false) {
    const key = [day,level,ghost,path,small].join()
    if (!made.has(key)) {
      const tier = tierOf(day), way = pathOf(path)
      const look = {metal:way?.metal, enamel:(way?.stone || glass)[tier], level, iron:ghost, small:small || recovery}
      const emblem = (way?.motifs || motifs)[day ? (day-1)%7 : 6]
      made.set(key, picture(day ? medal({...look,tier,emblem,gems:(day-1)%7+1}) : chalice({...look,emblem,shape:paths.indexOf(way)+1})))
    }
    return made.get(key)
  }
  const cupOf = (path) => pathOf(path)?.cup || cup
  const name = (day, path = here()) => day ? shield(day, path)[0] : cupOf(path)
  function show(event, path = here()) {
    const n=count(path), cycle=pathChoice.completed.filter((c)=>c.path===path).length+1, now=PranatmaFactory.doneOn(pathChoice,path)
    const away=(day)=>day-n===1?'Next practice':day-n+' practices away'
    // Other paths join the shelf once someone has walked a day of them.
    const others=['first',...paths.map((p)=>p.id)].filter((id)=>id===here()||id===path||count(id))
    $('details').innerHTML=`${others.length>1?'<div class="strip" id="shelves" role="group" aria-label="Paths">'+others.map((id)=>`<button class="chip" data-shelf="${id}" aria-pressed="${id===path}">${pathOf(id)?.name||'First path'}</button>`).join('')+'</div>':''}${n||cycle>1?'':trail.host('Your first shield is one practice away.')}<p class="note">${cycle>1?'Cycle '+cycle+' · '+now+' of 21 · Shields you earn again gain a crown.':n+' of 21 shields · Each new path day adds one.'}</p>
      ${earned(pathChoice,0,path)?'<button class="wide chip" id="trophy"><img width="42" alt="" src="'+art(0,crown(0,path),false,path,true)+'">'+cupOf(path)+'</button>':''}
      <div class="shelf">${tiers.map(([title,metal],week)=>{const have=Math.max(0,Math.min(7,n-week*7));return `<h3 class="tier ${have?'':'ahead'}">${title} <small>${metal} · ${have} of 7</small></h3><div class="week">${days.slice(week*7,week*7+7).map((day)=>{const [title]=shield(day,path),own=day<=n;return `<button data-shield="${day}" ${day===n+1?'class="next"':''} ${own?'':'disabled'} aria-label="Day ${day} · ${title}${own?'':' · '+away(day)}"><img alt="" decoding="async" loading="lazy" src="${own?art(day,crown(day,path),false,path,true):art(day,0,true,path,true)}"><span>${title}</span><small>${own?'Day '+day:away(day)}</small></button>`}).join('')}</div>`}).join('')}</div>
      ${earned(pathChoice,0,path)?'':`<div class="cup-ahead"><img alt="" decoding="async" src="${art(0,0,true,path,true)}"><span>${cupOf(path)}<small>Waiting after day 21</small></span></div>`}`
    modal('details','My shelf')
    if ($('trophy')) $('trophy').onclick=()=>reveal(0,false,path)
    for(const b of $('details').querySelectorAll('[data-shelf]')) b.onclick=()=>show(null,b.dataset.shelf)
    for(const b of $('details').querySelectorAll('[data-shield]:enabled')) b.onclick=()=>reveal(Number(b.dataset.shield),false,path)
  }
  // Each tier strikes the phone a little more richly. The last beat lands with the last note, one second in.
  const beats = { bronze: 800, silver: 620, gold: 460 }
  let strike
  // Turns the piece a little under a finger, so the light can be seen moving over the metal.
  function tilt(relic) {
    const lean=(x,y)=>{relic.style.setProperty('--x',x.toFixed(3));relic.style.setProperty('--y',y.toFixed(3))}
    relic.onpointermove=(e)=>{
      if (reduced() || (e.pointerType==='mouse' && !e.buttons)) return
      const box=relic.getBoundingClientRect(), part=(at,from,size)=>Math.max(-1,Math.min(1,(at-from)/size*2-1))
      relic.classList.add('held')
      lean(part(e.clientX,box.left,box.width),part(e.clientY,box.top,box.height))
    }
    relic.onpointerup=relic.onpointercancel=relic.onpointerleave=()=>{relic.classList.remove('held');lean(0,0)}
  }
  // Cold iron arrives, light climbs through it with the notes, and it settles into words. Looking again later skips the ceremony.
  function reveal(day, fresh = false, path = here()) {
    if (!earned(pathChoice, day, path)) return
    const message=day ? shield(day,path)[1] : pathOf(path)?.cupWords || 'Some days were easy. Some were not. You came back for all twenty-one.'
    const level=crown(day,path), face=art(day,level,false,path)
    const [stageName,metalName,kind]=tiers[tierOf(day)]
    const grade=day?`<p class="rank">${stageName} · ${metalName}${day%7?'':' · all seven stones'}</p>`:''
    const rank=grade+(level?`<p class="rank">Cycle ${level+1} · ${['Laurel','Gems','Halo'][level-1]} crown</p>`:'')
    // A finished day always points to the next one. The very first asks when to meet again.
    const ahead=fresh && (day ? day===1 && cycleOf(pathChoice)===1 && !pathChoice.anchor ? ['See tomorrow',trail.tomorrow] : null : ['Choose your next path',trail.choosePath])
    // One mention after the first week, and never again until the cup.
    const more=fresh && day===7 && path==='first' && cycleOf(pathChoice)===1 && !shop.owned
    const soon=fresh && day && !ahead ? `<p class="note">Next · ${lessonAt(pathChoice.character,day+1).title}</p>` : ''
    $('details').innerHTML=`<div class="award ${fresh?'ceremony':''}">
      <div class="relic ${day?'shield':'cup'} ${kind}">${fresh?'<b class="petals" aria-hidden="true">'+'<i></i>'.repeat(8)+'</b><b class="ripple" aria-hidden="true"></b>':''}<div class="piece">${fresh?`<img class="cast" src="${art(day,level,true,path)}" alt="">`:''}<div class="light"><img src="${face}" alt=""></div><b class="gleam" aria-hidden="true"></b></div></div>
      <div class="words"><h2>${name(day,path)}</h2>${rank}${day?`<p>${message}</p>`:trail.host(message)}${soon}
      ${ahead?`<button class="primary wide begin" id="goAhead">${ahead[0]}</button>`:''}<button class="${ahead?'chip':'primary'} wide" id="shareAward">Share ${day?'shield':'trophy'}</button>
      <div class="path-links">${more?'<button id="morePaths">See the other paths</button>':''}<button id="viewShelf">${day?'My shelf':'See all 21 shields'}</button><button id="styleAward">Preview or style</button></div></div></div>`
    const relic=$('details').querySelector('.relic'), gleam=relic.querySelector('.gleam')
    gleam.style.webkitMask=gleam.style.mask='url("'+face+'") center/contain no-repeat'
    tilt(relic)
    modal('details',day?'Day '+day+' · Shield earned':'21 days complete')
    trail.shareAward($('shareAward'),day,path)
    $('styleAward').onclick=()=>trail.styleAward(day,path)
    $('viewShelf').onclick=()=>show(null,path)
    if (more) $('morePaths').onclick=trail.choosePath
    if (ahead) $('goAhead').onclick=ahead[1]
    $(ahead?'goAhead':'shareAward').focus({preventScroll:true})
    if (!fresh) return
    shimmer('award')
    clearTimeout(strike)
    strike=setTimeout(()=>{ if (sheet.open && relic.isConnected && !session && !pathChoice.quiet) { feel(kind); feeling=false } }, reduced()?0:beats[kind])
  }
  return {art,name,show,count,crown,reveal}
})()
