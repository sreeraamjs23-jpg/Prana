process.env.TZ = 'Asia/Kolkata'
import test from 'node:test'
import assert from 'node:assert/strict'
const { summarise, usual, letter, card, hourName } = await import('../app/stats.mts')
const at = (day, hour = 9, minute = 0) => new Date(`${day}T${String(hour).padStart(2, '0')}:${String(minute).padStart(2, '0')}:00`).getTime()
const sit = (day, hour, extra = {}) => ({ id: -1, time: at(day, hour), length: 300, source: 'Explore', practice: 'long-exhale', ...extra })
const label = (r) => (r.day ? 'Your path' : r.practice === 'long-exhale' ? 'Long exhale' : 'Other breath')
const now = new Date('2026-01-14T21:10:00')

test('an empty journey has no numbers to be ashamed of', () => {
  const s = summarise([], [], now, label)
  assert.deepEqual([s.sessions, s.seconds, s.breaths, s.days, s.best, s.pattern, s.mix, s.feelings], [0, 0, 0, 0, 0, null, [], []])
  assert.equal(s.calendar.length, 28)
  assert.ok(s.calendar.every((d) => !d.active))
  assert.equal(s.hero, 'Your first quiet minute is waiting.')
  assert.equal(letter([], [], now, label), null)
  assert.equal(usual([], now), null)
})
test('totals use only what each session saved, and older sessions never invent breaths', () => {
  const s = summarise([sit('2026-01-13', 21, { breaths: 25 }), sit('2026-01-12', 21, { length: 600 }), sit('2026-01-10', 8, { breaths: -4 })], [], now, label)
  assert.deepEqual([s.sessions, s.seconds, s.average, s.breaths], [3, 1200, 400, 25])
  assert.equal(s.hero, 'You’ve gifted yourself 20 minutes of stillness.')
  assert.equal(summarise(Array.from({ length: 12 }, () => sit('2026-01-13', 9, { length: 1290 })), [], now, label).hero, 'You’ve gifted yourself 4\u00a0h\u00a018\u00a0m of stillness.')
})
test('days follow the phone’s own midnight, and a gap keeps the best run', () => {
  const s = summarise([
    { ...sit('2026-01-01', 23), time: at('2026-01-01', 23, 59) },
    { ...sit('2026-01-02', 0), time: at('2026-01-02', 0, 1) },
    sit('2026-01-03', 5), sit('2026-01-13', 9),
  ], ['2026-01-13', '2025-12-31', 'nonsense'], now, label)
  assert.deepEqual([s.days, s.best], [5, 4])
  assert.doesNotMatch(JSON.stringify(s), /broken|missed|lost|streak|\b0 day/i)
  assert.equal(s.calendar.at(-1).key, '2026-01-14')
  assert.equal(s.calendar.find((d) => d.key === '2026-01-02').active, true)
})
test('a clock set forward does not add sessions from the future', () => {
  assert.equal(summarise([sit('2026-03-01', 9)], [], now, label).sessions, 0)
})
test('quiet pattern needs three sessions and wraps around midnight', () => {
  assert.equal(summarise([sit('2026-01-13', 21), sit('2026-01-12', 21)], [], now, label).pattern, null)
  const s = summarise([sit('2026-01-13', 23), sit('2026-01-12', 0), sit('2026-01-11', 0), sit('2026-01-10', 9)], [], now, label)
  assert.equal(s.pattern, '4 sessions so far. You often settle around 12 AM, most of all with Long exhale.')
  assert.deepEqual(s.times.map((x) => [x.name, x.count]), [['Morning', 1], ['Midday', 0], ['Evening', 0], ['Night', 3]])
  assert.equal(hourName(12) + hourName(21), '12 PM9 PM')
})
test('the usual practice is offered only near its hour and only when it is recent', () => {
  const three = ['2026-01-13', '2026-01-12', '2026-01-10'].map((d) => sit(d, 21))
  assert.deepEqual(usual(three, now), { practice: 'long-exhale', hour: 21 })
  assert.equal(usual(three, new Date('2026-01-14T15:00:00')), null)
  assert.equal(usual(three, new Date('2026-04-14T21:00:00')), null)
  assert.equal(usual(three.map((r) => ({ ...r, practice: undefined })), now), null)
  assert.deepEqual(usual(three, new Date('2026-01-14T20:15:00')), { practice: 'long-exhale', hour: 21 })
})
test('practice mix folds the tail together and keeps every session', () => {
  const s = summarise(Array.from({ length: 7 }, (_, i) => sit('2026-01-13', 9, { practice: 'p' + i })), [], now, (r) => r.practice)
  assert.equal(s.mix.length, 5)
  assert.equal(s.mix.at(-1).name, 'Other practices')
  assert.equal(s.mix.reduce((n, m) => n + m.count, 0), 7)
})
test('the Sunday letter covers Monday to Sunday and speaks only of what happened', () => {
  const rows = [sit('2026-01-11', 21, { feeling: 'Calmer', note: 'secret worry' }), sit('2026-01-07', 21, { length: 720 }), sit('2026-01-05', 21), sit('2026-01-04', 21), sit('2026-01-12', 9)]
  const l = letter(rows, [], now, label)
  assert.deepEqual([l.key, l.from, l.sessions, l.days, l.seconds], ['2026-01-11', '2026-01-05', 3, 3, 1320])
  const text = l.lines.join(' ')
  assert.match(text, /3 times on 3 days/)
  assert.match(text, /22 minutes/)
  assert.match(text, /12 minutes.*Wednesday.*Long exhale/)
  assert.match(text, /calmer once/)
  assert.doesNotMatch(text, /secret|streak|missed|only/i)
  // On Sunday itself the letter is about the week that is ending.
  assert.equal(letter(rows, [], new Date('2026-01-11T10:00:00'), label).key, '2026-01-11')
  assert.equal(letter(rows, [], new Date('2026-01-10T10:00:00'), label).key, '2026-01-04')
})
test('a quiet week gets a kind letter, and discomfort gets care', () => {
  const quiet = letter([sit('2025-12-20', 9)], [], now, label)
  assert.equal(quiet.sessions, 0)
  assert.match(quiet.lines.join(' '), /quiet week/)
  const sore = letter([sit('2026-01-08', 9, { feeling: 'Uncomfortable' })], [], now, label)
  assert.match(sore.lines.join(' '), /breathe normally/)
  assert.match(sore.lines[0], /once/)
})
test('no card can carry a note, a feeling, a private name or an answer', () => {
  const secret = { note: 'secret', feeling: 'Calmer', name: 'After the divorce', email: 'a@b.c', answers: [1, 2] }
  const rows = [sit('2026-01-08', 21, secret), sit('2026-01-07', 21, secret), sit('2026-01-06', 21, secret)]
  const s = summarise(rows, [], now, label), l = letter(rows, [], now, label)
  const cards = [
    card('session', { record: { ...rows[0], breaths: 25 }, technique: 'Long exhale', rhythm: '4 · 6' }),
    card('award', { day: 7, name: 'Steady Lantern', cycle: 2 }),
    card('award', { day: 0, name: 'The Constellation Cup', cycle: 1 }),
    card('journey', { summary: s, shields: 7, character: 'Ember · Quiet fire' }),
    card('week', { letter: l }),
  ]
  assert.doesNotMatch(JSON.stringify(cards), /secret|calm|divorce|@|answers|feel/i)
  assert.deepEqual(cards[0].big, ['I paused', 'for 5 minutes.'])
  assert.deepEqual(cards[1].big, ['I kept', 'returning.'])
  assert.match(cards[1].text, /Day 7/)
  assert.match(cards[2].text, /21/)
  for (const c of cards) {
    assert.ok(c.text.length < 300)
    assert.ok(c.key && c.small.length <= 3)
  }
  assert.deepEqual(card('session', { record: { ...rows[0], length: 24 }, technique: 'x' }).big, ['I paused', 'for a moment.'])
})
