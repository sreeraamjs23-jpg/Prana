export const profiles = {
  Instagram: 'https://www.instagram.com/layarabreath/',
  YouTube: 'https://www.youtube.com/@layarabreath',
  X: 'https://x.com/layarabreath',
  Substack: 'https://substack.com/@sreeraamjs',
}

const logos = {
  Instagram:
    '<g fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="3" width="18" height="18" rx="5"/><circle cx="12" cy="12" r="4.25"/></g><circle cx="17.5" cy="6.5" r="1.2"/>',
  YouTube:
    '<path fill-rule="evenodd" d="M12 4c-9 0-10 .5-10.7 3.2a25 25 0 0 0 0 9.6C2 19.5 3 20 12 20s10-.5 10.7-3.2a25 25 0 0 0 0-9.6C22 4.5 21 4 12 4ZM10 8.6l6 3.4-6 3.4Z"/>',
  X: '<path fill-rule="evenodd" d="M2 2h6.3l5.1 6.8L19.3 2h2.2l-7 8.1L22.9 22h-6.4l-5.7-7.8L4 22H1.7l8-9.2ZM5.2 3.6l12.1 16.8h2.4L7.5 3.6Z"/>',
  Substack: '<path d="M3 2h18v2H3zm0 4h18v2H3zm0 4h18v12l-9-5-9 5z"/>',
}

export function channelLinks() {
  return Object.entries(profiles)
    .map(
      ([label, url]) =>
        `<a data-channel="${label}" href="${url}" target="_blank" rel="noopener noreferrer"><svg aria-hidden="true" viewBox="0 0 24 24" fill="currentColor" width="22" height="22">${logos[label]}</svg>${label === 'X' ? 'Twitter' : label}</a>`,
    )
    .join('')
}

export const timerAnswers = [
  [
    'What is Prāṇātma?',
    'Prāṇātma is a free pranayama app for adults, targeting a December 2026 release on Google Play. Try a one-minute breathing exercise on the website. The Android app will include a custom timer and a 21-day path.',
  ],
  [
    'What is the difference between My Path, My Rhythm and Explore?',
    'My Path gives you a lesson for the day. My Rhythm lets you set the pace and length yourself. Explore lets you pick a short break or learn a technique without choosing a character.',
  ],
  [
    'Where do my completed sessions go?',
    'Open My Path and choose History. Completed My Rhythm and Explore sessions appear there alongside lessons and any feeling you chose to save. Only a first trial or a daily lesson advances your path, at most once per day.',
  ],
  [
    'Why is my history missing on another device?',
    'The Android app keeps your history on the phone you use. On Android 9 and later, your phone’s own backup can bring it to a new phone with the same Google account, if backup and a screen lock are on. You can also save a copy with a password. There is no Prāṇātma account. The website timer does not save sessions.',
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
          .querySelectorAll(
            'dialog,script,style,button,noscript,svg,form,a[href="#companions"],[aria-hidden="true"]',
          )
          .forEach((e) => e.remove())
        for (const a of doc.querySelectorAll('a[href]')) {
          const target = new URL(a.getAttribute('href'), url).href
          if (a.classList.contains('practice')) {
            const line = doc.createElement('p')
            line.textContent =
              a.querySelector('strong').textContent +
              ' · ' +
              a.querySelector('.cue').textContent +
              ' · ' +
              a.querySelector('.duration').textContent.trim() +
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
          .filter((e) => e.textContent.trim())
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
    '# Prāṇātma\n\n> Free guided breathing exercises and pranayama for adults. No account or subscription.\n'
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
