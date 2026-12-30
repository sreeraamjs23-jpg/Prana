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
  const { earned, paths, pathOf, cycleOf } = PranatmaFactory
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
  function art(day, level = 0, ghost = false, path = here()) {
    const tier = day ? Math.floor((day-1)/7) : 2
    const way = pathOf(path), marks = way?.motifs || motifs
    const metal = way?.metal || [['#a35a2c','#ffd9b0','#c77b43','#f0b27c','#8d4a22'],['#6f98a3','#f3fdff','#8fb5bd','#d5eef2','#587e88'],['#ba7130','#fff4bc','#da9542','#ffdf94','#a96427']][tier]
    const color = (way?.stone || ['#74371d','#24556a','#503674'])[tier]
    const outline = ['M100 12Q135 35 177 32V96Q177 157 100 198Q23 157 23 96V32Q65 35 100 12Z',
      'M100 10L183 57 162 149 100 198 38 149 17 57Z',
      'M100 6Q118 41 164 23L182 71Q175 161 100 202Q25 161 18 71L36 23Q82 41 100 6Z'][tier]
    if (ghost) return 'data:image/svg+xml;charset=utf-8,'+encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="300" height="300" viewBox="-6 0 212 212"><g fill="${color}" fill-opacity=".3" stroke="${metal[2]}" stroke-width="3" stroke-linejoin="round" stroke-linecap="round"><path d="${outline}"/><path fill="none" d="${marks[(day-1)%7]}"/></g></svg>`)
    const leaves = Array.from({length:6},(_,i)=>{const a=(200+i*22)*Math.PI/180,x=100+112*Math.cos(a),y=100-112*Math.sin(a);return `<path d="M0-11Q8 0 0 11Q-8 0 0-11Z" transform="translate(${x.toFixed(1)} ${y.toFixed(1)}) rotate(${(340-i*22+18).toFixed(0)})"/>`}).join('')
    const laurel = `<g class="laurel" fill="url(#gold)"><g>${leaves}</g><g transform="matrix(-1 0 0 1 200 0)">${leaves}</g></g>`
    const gems = [[-26,12],[0,2],[26,12]].map(([x,y])=>`<path d="M${100+x} ${y-13}l8 8-8 12-8-12Z" fill="${['#9fe8ff','#ffd1f0','#9fe8ff'][x/26+1]}" stroke="url(#gold)" stroke-width="2"/>`).join('')
    const halo = `<circle cx="100" cy="100" r="121" fill="none" stroke="url(#gold)" stroke-width="2"/><circle cx="100" cy="100" r="126" fill="none" stroke="url(#gold)" stroke-width="4" stroke-dasharray="2 14" stroke-linecap="round"/>`
    const extra = (level > 2 ? halo : '') + (level > 0 ? laurel : '') + (level > 1 ? gems : '')
    const rings = Array.from({length:21},(_,i)=>`<circle cx="100" cy="47" r="${i<day?2:1}" transform="rotate(${360*i/21} 100 100)" fill="${i<day?'#ffe0a4':'#99734a'}"/>`).join('')
    const body = day ? `<path d="${outline}" fill="url(#stone)" stroke="url(#gold)" stroke-width="5"/>
      <path d="${outline}" transform="translate(9 9) scale(.91)" fill="none" stroke="#eeb872"/>
      <circle cx="100" cy="100" r="60" fill="#090f1e" stroke="url(#gold)" stroke-width="2"/>
      ${rings}<path d="${marks[(day-1)%7]}" stroke="url(#gold)" fill="none" stroke-width="4" stroke-linejoin="round" stroke-linecap="round"/>
      <path d="M100 165l6 8-6 8-6-8Z" fill="#fff0bf"/>` :
      `<path d="M52 57H14Q18 123 84 121 M148 57H186Q182 123 116 121" fill="none" stroke="url(#gold)" stroke-width="9"/>
      <path fill="url(#gold)" d="M43 40H157Q152 121 109 137Q103 166 136 172V181H64V172Q97 166 91 137Q48 121 43 40Z"/>
      <path d="M42 42H158M55 189H145" stroke="#ffe8a6" stroke-width="9" stroke-linecap="round"/>
      <circle cx="100" cy="86" r="33" fill="#191729" stroke="#ffe4a3" stroke-width="3"/>
      <path d="${marks[6]}" transform="translate(38 24) scale(.62)" stroke="#ffda8d" fill="none" stroke-width="5"/>
      <path d="M100 1L104 15 118 19 104 23 100 36 96 23 82 19 96 15Z" fill="#ffe9a7"/>`
    return 'data:image/svg+xml;charset=utf-8,'+encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="900" height="900" viewBox="${level ? '-30 -30 260 260' : '-6 0 212 212'}">
      <defs><linearGradient id="gold">${metal.map((tone,i)=>`<stop offset="${[0,.25,.56,.8,1][i]}" stop-color="${tone}"/>`).join('')}</linearGradient>
      <radialGradient id="stone"><stop stop-color="${color}"/><stop offset=".8" stop-color="${color}"/><stop offset="1" stop-color="#0d1322"/></radialGradient></defs>${extra}${body}</svg>`)
  }
  const cupOf = (path) => pathOf(path)?.cup || cup
  const name = (day, path = here()) => day ? shield(day, path)[0] : cupOf(path)
  function show(event, path = here()) {
    const n=count(path), cycle=pathChoice.completed.filter((c)=>c.path===path).length+1, now=PranatmaFactory.doneOn(pathChoice,path)
    const away=(day)=>day-n===1?'Next practice':day-n+' practices away'
    // Other paths join the shelf once someone has walked a day of them.
    const others=['first',...paths.map((p)=>p.id)].filter((id)=>id===here()||id===path||count(id))
    $('details').innerHTML=`${others.length>1?'<div class="strip" id="shelves" role="group" aria-label="Paths">'+others.map((id)=>`<button class="chip" data-shelf="${id}" aria-pressed="${id===path}">${pathOf(id)?.name||'First path'}</button>`).join('')+'</div>':''}${n||cycle>1?'':trail.host('Your first shield is one practice away.')}<p class="note">${cycle>1?'Cycle '+cycle+' · '+now+' of 21 · Shields you earn again gain a crown.':n+' of 21 shields · Each new path day adds one.'}</p>
      ${earned(pathChoice,0,path)?'<button class="wide chip" id="trophy"><img width="42" alt="" src="'+art(0,crown(0,path),false,path)+'">'+cupOf(path)+'</button>':''}
      <div class="shelf">${days.map((day)=>{const [title]=shield(day,path),own=day<=n;return `<button data-shield="${day}" ${own?'':'disabled'} aria-label="Day ${day} · ${title}${own?'':' · '+away(day)}"><img alt="" loading="lazy" src="${own?art(day,crown(day,path),false,path):art(day,0,true,path)}"><span>${own?'Day '+day:title}</span>${own?'':'<small>'+away(day)+'</small>'}</button>`}).join('')}</div>`
    modal('details','My shelf')
    if ($('trophy')) $('trophy').onclick=()=>reveal(0,false,path)
    for(const b of $('details').querySelectorAll('[data-shelf]')) b.onclick=()=>show(null,b.dataset.shelf)
    for(const b of $('details').querySelectorAll('[data-shield]:enabled')) b.onclick=()=>reveal(Number(b.dataset.shield),false,path)
  }
  // A new award swells, arrives, then settles into words. Looking again later skips the ceremony.
  function reveal(day, fresh = false, path = here()) {
    if (!earned(pathChoice, day, path)) return
    const message=day ? shield(day,path)[1] : pathOf(path)?.cupWords || 'Some days were easy. Some were not. You came back for all twenty-one.'
    const level=crown(day,path), picture=art(day,level,false,path)
    const rank=level?`<p class="rank">Cycle ${level+1} · ${['Laurel','Gems','Halo'][level-1]} crown</p>`:''
    // A finished day always points to the next one. The very first asks when to meet again.
    const ahead=fresh && (day ? day===1 && cycleOf(pathChoice)===1 && !pathChoice.anchor ? ['See tomorrow',trail.tomorrow] : null : ['Choose your next path',trail.choosePath])
    // One mention after the first week, and never again until the cup.
    const more=fresh && day===7 && path==='first' && cycleOf(pathChoice)===1 && !shop.owned
    const soon=fresh && day && !ahead ? `<p class="note">Next · ${lessonAt(pathChoice.character,day+1).title}</p>` : ''
    $('details').innerHTML=`<div class="award ${fresh?'ceremony':''}">
      <div class="relic ${day?'shield':'cup'}">${fresh?'<b class="petals" aria-hidden="true">'+'<i></i>'.repeat(8)+'</b>':''}<img src="${picture}" alt="">${fresh?'<b class="gleam" aria-hidden="true"></b>':''}</div>
      <div class="words"><h2>${name(day,path)}</h2>${rank}${day?`<p>${message}</p>`:trail.host(message)}${soon}
      ${ahead?`<button class="primary wide begin" id="goAhead">${ahead[0]}</button>`:''}<button class="${ahead?'chip':'primary'} wide" id="shareAward">Share ${day?'shield':'trophy'}</button>
      <div class="path-links">${more?'<button id="morePaths">See the other paths</button>':''}<button id="viewShelf">${day?'My shelf':'See all 21 shields'}</button><button id="styleAward">Preview or style</button></div></div></div>`
    if (fresh) {
      const mask='url("'+picture+'") center/contain no-repeat'
      const gleam=$('details').querySelector('.gleam')
      gleam.style.webkitMask=mask
      gleam.style.mask=mask
    }
    modal('details',day?'Day '+day+' · Shield earned':'21 days complete')
    trail.shareAward($('shareAward'),day,path)
    $('styleAward').onclick=()=>trail.styleAward(day,path)
    $('viewShelf').onclick=()=>show(null,path)
    if (more) $('morePaths').onclick=trail.choosePath
    if (ahead) $('goAhead').onclick=ahead[1]
    $(ahead?'goAhead':'shareAward').focus({preventScroll:true})
    if (!fresh) return
    shimmer('award')
    // The touch lands with the shield, after the quiet moment.
    setTimeout(()=>{ if (sheet.open && !session && !pathChoice.quiet) { feel('complete'); feeling=false } }, reduced()?0:300)
  }
  return {art,name,show,count,crown,reveal}
})()
