// Only confirmed profile URLs belong here. Share links aren't social identities.
export const profiles = {
  YouTube: '',
  Instagram: '',
  X: '',
  Substack: 'https://substack.com/@sreeraamjs',
}

const profileRules = {
  YouTube: /^https:\/\/(?:www\.)?youtube\.com\/(?:@[\w.-]+|channel\/[\w-]+)\/?$/,
  Instagram: /^https:\/\/(?:www\.)?instagram\.com\/[\w.]+\/?$/,
  X: /^https:\/\/x\.com\/\w{1,15}\/?$/,
  Substack: /^https:\/\/substack\.com\/@[\w.-]+\/?$/,
}

export function channelLinks(prefix, accounts = profiles) {
  return Object.entries(accounts)
    .map(([label, url]) => {
      if (!Object.hasOwn(profileRules, label) || (url && !profileRules[label].test(url)))
        throw Error('Unsupported social profile URL')
      const target = url || prefix + 'channels/#' + label.toLowerCase()
      return `<a data-channel="${label}" href="${target}"${url ? ' target="_blank" rel="noopener noreferrer"' : ''}>${label}</a>`
    })
    .join('')
}

export const timerAnswers = [
  [
    'What is Breathloom?',
    'Breathloom is a free breathing timer and pranayama app for adults. You can practise in a browser without an account. Start with a minute, set your own rhythm or follow a 21-day path.',
  ],
  [
    'What is the difference between My Path, Studio and Explore?',
    'My Path gives you a lesson for the day. Studio lets you set the pace and length yourself. Explore lets you pick a short break or learn a technique without choosing a character.',
  ],
  [
    'Where do my completed sessions go?',
    'Open My Path and choose History. Completed Studio and Explore sessions appear there alongside lessons and any feeling you chose to save. Only a first trial or a daily lesson advances your path, at most once per day.',
  ],
  [
    'Why is my history missing on another device?',
    'Your practice stays in this browser on this device. A different browser, device or site address has separate storage. There is no account or cloud backup. Clearing browser data can erase the record.',
  ],
  [
    'How does the moving light guide me?',
    'Follow the opening petals as you breathe in and the closing petals as you breathe out. Bloom and Wave use the same timer. Choose a still guide in Settings if you prefer less motion. The app never measures your breathing.',
  ],
  [
    'What if the count feels too long?',
    'Stop following the count and breathe normally. Choose your own pace or a shorter rhythm next time. Stop if you feel dizzy, breathless or uncomfortable. Seek medical help for severe or persistent symptoms.',
  ],
]

// Read the same pre-rendered articles that visitors get. No request-time user-agent logic.
export async function writeReadingCopies(tab, pages, save, link) {
  const articles = await tab.evaluate(
    (entries) =>
      entries.map(({ body, url, title, description }) => {
        const doc = new DOMParser().parseFromString(body, 'text/html')
        doc
          .querySelectorAll('dialog,script,style,button,noscript,svg,[aria-hidden="true"]')
          .forEach((e) => e.remove())
        for (const a of doc.querySelectorAll('a[href]')) {
          const target = new URL(a.getAttribute('href'), url).href
          if (a.classList.contains('card')) {
            const line = doc.createElement('p')
            line.textContent =
              a.querySelector('h3').textContent +
              ' · ' +
              a.querySelector('.picture span').textContent.trim() +
              ' (' +
              target +
              ')'
            a.replaceWith(line)
          } else if (!a.closest('p,li')) {
            const line = doc.createElement('p')
            line.textContent = a.textContent.trim() + ' (' + target + ')'
            a.replaceWith(line)
          } else a.append(' (' + target + ')')
        }
        const text = Array.from(doc.querySelectorAll('h1,h2,h3,summary,p,li,figcaption'))
          .map((e) => {
            e.querySelectorAll('br').forEach((br) => br.replaceWith(' '))
            const prefix =
              { H1: '# ', H2: '## ', H3: '### ', SUMMARY: '### ', LI: '- ' }[e.tagName] || ''
            return prefix + e.textContent.trim().replace(/\s+/g, ' ')
          })
          .join('\n\n')
        return { title, url, description, text }
      }),
    pages,
  )
  const intro =
    '# Breathloom\n\n> Free guided breathing exercises and pranayama for adults. No account or subscription.\n'
  save(
    'llms.txt',
    intro +
      '\n## Guides and tools\n\n' +
      articles
        .map(({ url, title, description }) => `- [${title}](${url}) — ${description}`)
        .join('\n') +
      '\n\n[All guides in plain text](' +
      link('llms-full.txt') +
      ')\n',
  )
  save(
    'llms-full.txt',
    intro + '\n' + articles.map(({ url, text }) => url + '\n\n' + text).join('\n\n---\n\n') + '\n',
  )
}
