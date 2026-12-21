'use strict'
// The course ledger survives repeats. Neither journal entries nor streaks determine awards.
const shelf = (() => {
  const shields = [
    ['First Light', 'You made room for a first breath.'],
    ['Still Water', 'You returned for a second day. That choice matters.'],
    ['Mountain', 'You gave yourself three moments of steady ground.'],
    ['Crescent', 'You kept a little space for yourself today.'],
    ['Seed', 'Five practices grew from one decision to begin.'],
    ['North Star', 'You found your way back to your seat.'],
    ['Lotus', 'Seven days of practice. You’ve built a rhythm of your own.'],
    ['Horizon', 'You began a second chapter at your own pace.'],
    ['Ripple', 'Nine days of noticing one breath at a time.'],
    ['Summit', 'Ten times you chose to pause. Take that in.'],
    ['Moonrise', 'You’ve crossed the halfway point in your own time.'],
    ['Banyan', 'Your practice has roots now. You’ve returned twelve times.'],
    ['Compass', 'You made time to listen again today.'],
    ['Water Lily', 'Fourteen days of practice. You’ve earned a quiet celebration.'],
    ['Sunburst', 'You opened the last chapter with another small choice.'],
    ['Ocean', 'You made room for stillness on sixteen different days.'],
    ['Himalaya', 'Seventeen days behind you. Notice how far you’ve come.'],
    ['Eclipse', 'You stayed curious enough to return eighteen times.'],
    ['Bodhi', 'You gave yourself nineteen chances to pay attention.'],
    ['Polaris', 'Twenty days of showing up. That is remarkable.'],
    ['Golden Bloom', 'You completed every lesson. This final shield is yours.'],
  ]
  const cup = 'The Constellation Cup'
  const count = () => Math.min(21, Math.max(pathChoice.lessons.length, pathChoice.advanced.length))
  const motifs = [
    'M64 116H136 M75 115A25 25 0 0 1 125 115 M100 68V79 M69 81L77 89 M131 81L123 89 M82 129H118',
    'M60 85Q80 72 100 85T140 85 M60 101Q80 88 100 101T140 101 M65 117Q83 104 100 117T135 117',
    'M54 122L81 84 90 96 107 67 147 122Z M90 96L103 90 111 98 121 87 M90 96L75 122',
    'M110 65A33 33 0 1 0 135 111A34 34 0 0 1 110 65Z M124 72V91 M115 81H133',
    'M100 132V100Q100 68 137 68Q137 101 100 100 M100 115Q65 115 65 84Q100 84 100 115 M78 132H122',
    'M100 59L109 91 140 100 109 109 100 141 91 109 60 100 91 91Z M75 75L85 85 M115 115L125 125 M75 125L85 115 M115 85L125 75',
    'M100 125Q68 99 100 65Q132 99 100 125Z M100 125Q63 127 61 89Q87 89 100 125Q113 89 139 89Q137 127 100 125 M80 133H120',
  ]
  function art(day) {
    const tier = Math.floor((day-1)/7)
    const color = ['#74371d','#24556a','#503674'][tier]
    const outline = ['M100 12Q135 35 177 32V96Q177 157 100 198Q23 157 23 96V32Q65 35 100 12Z',
      'M100 10L183 57 162 149 100 198 38 149 17 57Z',
      'M100 6Q118 41 164 23L182 71Q175 161 100 202Q25 161 18 71L36 23Q82 41 100 6Z'][tier]
    const rings = Array.from({length:21},(_,i)=>`<circle cx="100" cy="47" r="${i<day?2:1}" transform="rotate(${360*i/21} 100 100)" fill="${i<day?'#ffe0a4':'#99734a'}"/>`).join('')
    const body = day ? `<path d="${outline}" fill="url(#stone)" stroke="url(#gold)" stroke-width="5"/>
      <path d="${outline}" transform="translate(9 9) scale(.91)" fill="none" stroke="#eeb872"/>
      <circle cx="100" cy="100" r="60" fill="#090f1e" stroke="url(#gold)" stroke-width="2"/>
      ${rings}<path d="${motifs[(day-1)%7]}" stroke="url(#gold)" fill="none" stroke-width="4" stroke-linejoin="round" stroke-linecap="round"/>
      <path d="M100 165l6 8-6 8-6-8Z" fill="#fff0bf"/>` :
      `<path d="M52 57H14Q18 123 84 121 M148 57H186Q182 123 116 121" fill="none" stroke="url(#gold)" stroke-width="9"/>
      <path fill="url(#gold)" d="M43 40H157Q152 121 109 137Q103 166 136 172V181H64V172Q97 166 91 137Q48 121 43 40Z"/>
      <path d="M42 42H158M55 189H145" stroke="#ffe8a6" stroke-width="9" stroke-linecap="round"/>
      <circle cx="100" cy="86" r="33" fill="#191729" stroke="#ffe4a3" stroke-width="3"/>
      <path d="${motifs[6]}" transform="translate(38 24) scale(.62)" stroke="#ffda8d" fill="none" stroke-width="5"/>
      <path d="M100 1L104 15 118 19 104 23 100 36 96 23 82 19 96 15Z" fill="#ffe9a7"/>`
    return 'data:image/svg+xml;charset=utf-8,'+encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="900" height="900" viewBox="-6 0 212 212">
      <defs><linearGradient id="gold"><stop stop-color="#ba7130"/><stop offset=".25" stop-color="#fff4bc"/><stop offset=".56" stop-color="#da9542"/><stop offset=".8" stop-color="#ffdf94"/><stop offset="1" stop-color="#a96427"/></linearGradient>
      <radialGradient id="stone"><stop stop-color="${color}"/><stop offset=".8" stop-color="${color}"/><stop offset="1" stop-color="#0d1322"/></radialGradient></defs>${body}</svg>`)
  }
  const name = day => day ? shields[day-1][0] : cup
  function show() {
    const n=count()
    $('details').innerHTML=`<p class="note">${n} of 21 shields · Each new path day adds one.</p>
      ${n===21?'<button class="wide chip" id="trophy"><img width="42" alt="" src="'+art(0)+'">'+cup+'</button>':''}
      <div class="shelf">${shields.map(([title],i)=>`<button data-shield="${i+1}" ${i<n?'':'disabled'} aria-label="Day ${i+1} · ${i<n?title:'Locked'}">${i<n?'<img alt="" src="'+art(i+1)+'">':'<span>◇</span>'}Day ${i+1}</button>`).join('')}</div>`
    modal('details','My shelf')
    if ($('trophy')) $('trophy').onclick=()=>reveal(0)
    for(const b of $('details').querySelectorAll('[data-shield]:enabled')) b.onclick=()=>reveal(Number(b.dataset.shield))
  }
  function reveal(day) {
    if (count() < (day || 21)) return
    const message=day ? shields[day-1][1] : 'You kept returning, even when the days looked different. Twenty-one practices, each one your own. You did it.'
    $('details').innerHTML=`<div class="award">
      <img src="${art(day)}" alt="" class="${day?'shield':'cup'}">
      <h2>${name(day)}</h2><p>${message}</p>
      <button class="primary wide" id="shareAward">Share ${day?'shield':'trophy'}</button>
      <button class="wide" id="viewShelf">${day?'My shelf':'See all 21 shields'}</button></div>`
    modal('details',day?'Day '+day+' · Shield earned':'21 days complete')
    $('shareAward').onclick=()=>trail.shareAward(day)
    $('viewShelf').onclick=show
    $('shareAward').focus({preventScroll:true})
  }
  return {art,name,show,count,reveal}
})()
