// Original vector miniatures. IDs and colours come from the local catalogue.
// Each image has its own SVG scope, so gradients never leak between portraits.
const repeat = (n: number, draw: (i: number) => string) =>
  Array.from({ length: n }, (_, i) => draw(i)).join('')
const gold = 'url(#gold)'
function ring(r: number, stroke = gold, width = 1, alpha = 1, cx = 160, cy = 160) {
  return `<circle cx="${cx}" cy="${cy}" r="${r}" stroke="${stroke}" stroke-width="${width}" opacity="${alpha}" fill="none"/>`
}
function disc(x: number, y: number, r: number, fill: string, alpha = 1) {
  return `<circle cx="${x}" cy="${y}" r="${r}" fill="${fill}" opacity="${alpha}"/>`
}
const star = (x: number, y: number, s: number) =>
  `<g transform="translate(${x} ${y}) scale(${s})"><path d="M0-17Q1-1 12 0Q1 1 0 17Q-1 1-12 0Q-1-1 0-17" fill="#fff7cb"/>${disc(0, 0, 24, 'url(#fire)', 0.6)}</g>`
function motif(id: string, color: string) {
  switch (id) {
    case 'spark':
      return `${disc(159, 143, 83, 'url(#mist)')}${disc(159, 143, 54, 'url(#moon)')}
 <path d="M185 96A54 54 0 1 0 207 168A47 47 0 1 1 185 96" fill="#caf0ff"/>
 ${ring(60, color, 0.5, 0.7, 159, 143)}
 <g transform="rotate(-29 160 158)">
 ${repeat(22, (i) => `<path d="M73 121C-6 ${201 + i} 187 ${238 - i} 257 161 Q${291 - i} 115 212 117" fill="none" stroke="${i % 3 ? '#ff984b' : '#fff3b4'}" stroke-width=".85" opacity=".66"/>`)}
 ${disc(257, 161, 47, 'url(#fire)')}${star(257, 161, 1.25)}</g>${star(177, 115, 0.72)}`
    case 'giant':
      return `<g transform="translate(160 157)">${repeat(80, (i) => `<path transform="rotate(${i * 4.5})" d="M0-59V-${i % 4 ? 99 : 129}" stroke="#ffce78" opacity="${i % 4 ? 0.37 : 0.85}" stroke-width="${i % 4 ? 0.55 : 1}"/>`)}</g>
 ${disc(160, 157, 125, 'url(#fire)')}${disc(160, 157, 46, gold)}${ring(52, gold, 1.3, 0.95, 160, 157)}
 <path fill="#505182" stroke="#fbb276" d="M13 188L65 146L96 170L113 157L164 196L218 144L243 169L277 122L307 181V244H12Z"/>
 <path fill="#282e59" stroke="#c89583" d="M0 109L60 158L84 142L148 197L189 175L217 190L285 151L320 181V260H0Z"/>
 ${star(160, 86, 0.48)}`
    case 'alchemist':
      return `${ring(84, color, 0.7, 0.55, 160, 144)}${ring(88, color, 0.45, 0.4, 160, 144)}
 <path d="M160 47L248 190H72Z" stroke="${gold}" fill="none"/>
 ${repeat(3, (k) => repeat(11, (i) => `<path d="M${55 + k * 105} 70C${24 + k * 136} ${168 - i} ${267 - k * 104} ${90 + i * 2} 160 157 C${91 + i * 3} ${193 - i} ${237 - i * 2} ${171 + i * 2} 160 223" transform="rotate(${(i - 5) * 1.3} 160 157)" fill="none" stroke="${[color, '#ffca7c', '#fff0c9'][k]}" stroke-width=".97" opacity=".85"/>`))}
 ${star(160, 157, 1.5)}${star(160, 61, 0.66)}${star(57, 73, 0.64)}${star(263, 73, 0.64)}`
    case 'sentinel':
      return `${repeat(8, (i) => ring(66 + i * 4, color, 0.8, 0.94 - i * 0.105, 160, 150))}
 <path d="M75 223V163Q75 95 160 49Q245 95 245 163V223" stroke="${gold}" fill="none" stroke-width="2"/>
 ${ring(10, gold, 4, 1, 160, 103)}${disc(160, 192, 12, gold)}
 <path d="M106 181C132 161 108 110 160 108C212 110 188 161 214 181Q160 204 106 181Z" fill="url(#bronze)" stroke="#ffe7aa" stroke-width="2"/>
 ${repeat(4, (i) => `<path d="M${112 + i * 3} ${177 - i * 4} Q160 ${196 - i * 5} ${208 - i * 3} ${177 - i * 4}" fill="none" stroke="#ffdf9c"/>`)}
 <path d="M160 117L165 137L174 144L165 147L160 162L155 147L146 144L155 137Z" fill="${gold}"/>${star(160, 63, 0.66)}${star(101, 146, 0.48)}${star(219, 146, 0.48)}`
    case 'architect':
      return `${repeat(7, (i) => `<path d="M${50 + 13 * i} 229V154Q${50 + 13 * i} ${93 + 12 * i} 160 ${42 + 17 * i}Q${270 - 13 * i} ${93 + 12 * i} ${270 - 13 * i} 154V229Z" stroke="${gold}" stroke-width="${i % 2 ? 0.8 : 2}" fill="#101827" fill-opacity=".37"/>`)}
 ${repeat(2, (k) => repeat(4, (i) => `<path transform="translate(${k * 146} 0)" d="M${24 + i * 5} 230V165 Q25 132 87 ${98 + i * 7}Q149 132 ${150 - i * 5} 165V230" stroke="${gold}" fill="none" stroke-width="${i === 0 ? 2 : 0.75}"/>`))}
 ${disc(160, 196, 60, 'url(#fire)')}${star(160, 178, 1.2)}${star(160, 81, 0.5)}`
    default:
      return `${disc(160, 140, 105, 'url(#mist)')}${ring(78, color, 0.8, 0.65, 160, 140)}
 ${star(160, 98, 1.65)}${star(130, 72, 0.43)}${star(199, 119, 0.37)}
 <path d="M160 189Q114 174 112 122Q156 140 160 189Q164 140 208 122Q206 174 160 189Z" fill="url(#jade)" stroke="#fff3b0"/>
 <path d="M72 151Q119 147 160 189Q201 147 248 151Q232 202 160 202Q88 202 72 151Z" fill="url(#jade)" stroke="#fff3b0" stroke-width="1.65"/>
 ${repeat(6, (i) => `<ellipse cx="160" cy="${206 + i * 6}" rx="${24 + i * 12}" ry="${3 + i * 0.8}" stroke="${color}" fill="none" opacity=".8"/>`)}`
  }
}
const cache = new Map<string, string>()
export function art(id: string, color: string) {
  const prior = cache.get(id)
  if (prior) return prior
  let seed = 46431
  const random = () => (seed = Math.imul(16807, seed) >>> 0) / 4294967296
  const ember = id === 'ember'
  const defs = `<defs>
 <radialGradient id="mist"><stop stop-color="${color}" stop-opacity=".87"/><stop offset="1" stop-color="${color}" stop-opacity="0"/></radialGradient>
 <radialGradient id="fire"><stop stop-color="#fffbd9"/><stop offset=".12" stop-color="#ffdb80"/><stop offset=".4" stop-color="#ff871c" stop-opacity=".69"/><stop offset="1" stop-color="#fe7217" stop-opacity="0"/></radialGradient>
 <radialGradient id="moon" cx=".35" cy=".65" r=".7"><stop stop-color="#bcf1ff"/><stop offset=".59" stop-color="#5994be"/><stop offset="1" stop-color="#172d53"/></radialGradient>
 <linearGradient id="gold" x2=".4" y2="1"><stop stop-color="#fff8de"/><stop offset=".39" stop-color="#ffc06b"/><stop offset=".65" stop-color="#fff2b5"/><stop offset="1" stop-color="#c77336"/></linearGradient>
 <linearGradient id="bronze"><stop stop-color="#904227"/><stop offset=".32" stop-color="#ffe394"/><stop offset=".62" stop-color="#bb5d26"/><stop offset="1" stop-color="#571e1b"/></linearGradient>
 <linearGradient id="jade" x2="0" y2="1"><stop stop-color="#9cfad6"/><stop offset="1" stop-color="#044945"/></linearGradient>
 <linearGradient id="sky" x2="0" y2="1"><stop stop-color="#060f21"/><stop offset=".38" stop-color="#162036"/><stop offset=".75" stop-color="${color}"/><stop offset="1" stop-color="#091728"/></linearGradient>
 <clipPath id="edge"><circle cx="160" cy="160" r="131"/></clipPath></defs>`
  const stars = repeat(128, () =>
    disc(26 + 268 * random(), 26 + 268 * random(), 0.3 + random() ** 3, '#fff1bc', 0.4 + 0.6 * random()),
  )
  const border =
    ring(142, gold, 0.7, 0.78) +
    ring(135, gold, 0.55, 0.65) +
    repeat(
      72,
      (i) =>
        `<path transform="rotate(${5 * i} 160 160)" d="M160 21v${i % 3 ? 1.5 : 5}" stroke="${gold}" opacity=".8"/>`,
    ) +
    repeat(
      4,
      (i) =>
        `<g transform="rotate(${90 * i} 160 160)"><path d="M149 19L160 6L171 19L160 30Z" fill="#172234" stroke="${gold}"/>${star(160, 18, 0.45)}</g>`,
    )
  const landscape =
    repeat(3, (i) => {
      let y = 191 + i * 13
      const line = repeat(58, (j) => {
        y += random() * 12 - 6
        return 'L' + j * 6 + ' ' + Math.round(y + Math.sin(j * 0.11) * 24)
      })
      return `<path d="M0 200${line}V320H0Z" stroke="${color}" stroke-width=".7" fill="${['#252740', '#111d30', '#091221'][i]}"/>`
    }) +
    `<path d="M0 234Q160 225 320 234V320H0Z" fill="#0a1726"/>` +
    repeat(40, (i) => {
      const w = random() * 30 + 2
      return `<path d="M${160 - w + random() * 17 - 9} ${232 + i * 1.33}h${w * 2}" stroke="${i % 4 ? color : '#ffdf9e'}" opacity="${0.25 + 0.65 * random()}"/>`
    }) +
    star(160, 242, 0.52)
  const jewel = `${disc(160, 161, 159, 'url(#mist)', 0.45)}<g clip-path="url(#edge)">${disc(160, 160, 131, 'url(#sky)')}${stars}${motif(id, color)}${landscape}</g>${ring(131, gold, 1.5)}${border}`
  const flame = `${disc(160, 160, 150, 'url(#fire)', 0.52)}${stars}${ring(127, gold, 0.65, 0.53)}${ring(114, gold, 0.45, 0.55)}
 ${repeat(32, (i) => `<ellipse cx="160" cy="160" rx="${80 + Math.sin(i * 0.8) * 9}" ry="${57 + Math.sin(i * 0.55) * 12}" fill="none" stroke="${gold}" opacity=".67" stroke-width=".85" transform="rotate(${i * 11.25} 160 160)"/>`)}
 ${disc(160, 160, 96, 'url(#fire)')}${disc(160, 160, 60, 'url(#fire)')}${disc(160, 160, 29, 'url(#fire)')}${star(160, 160, 1.5)}
 ${repeat(80, (i) => disc(160 + Math.cos(i) * random() * 104, 160 + Math.sin(i) * random() * 104, random() * 1.4, '#fff4ad'))}
 ${star(160, 33, 0.7)}${star(160, 287, 0.7)}${star(33, 160, 0.48)}${star(287, 160, 0.48)}`
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 320 320">${defs}${ember ? flame : jewel}</svg>`
  const src = 'data:image/svg+xml,' + encodeURIComponent(svg)
  cache.set(id, src)
  return src
}
