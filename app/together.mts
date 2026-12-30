// An invite is six characters. It says which practice, how long and which minute, and nothing about the person.
// Both phones work out the same moment from their own clocks, so there is no server in between.

/** Never reorder or remove. The place in this list is part of every invite. None of these holds the breath. */
export const SHARED = ['long-exhale', 'sama-vritti', 'resonance', 'anulom-vilom', 'bhramari', 'deep-breath'] as const
export type Meeting = { practice: (typeof SHARED)[number]; minutes: number; start: number }

const LETTERS = '0123456789ABCDEFGHJKMNPQRSTVWXYZ'
const MINUTE = 60_000
const TURN = 4096 // Minutes before the same six characters could mean another day.
const DAY = 1440
const check = (value: number) => Math.imul(value ^ 0x2c1b3c6d, 0x9e3779b1) >>> 24

export function invite({ practice, minutes, start }: Meeting): string {
  const place = SHARED.indexOf(practice)
  if (place < 0 || !Number.isInteger(minutes) || minutes < 1 || minutes > 30 || !Number.isSafeInteger(start) || start <= 0 || start % MINUTE) throw new RangeError('Invalid invite')
  const value = ((place << 5) | minutes) * TURN + ((start / MINUTE) % TURN)
  let rest = value * 256 + check(value), code = ''
  for (let i = 0; i < 6; i++) {
    code = LETTERS[rest % 32] + code
    rest = Math.floor(rest / 32)
  }
  return code
}

/** Letters people mix up are read kindly. */
export const tidy = (text: string): string =>
  text.toUpperCase().replace(/O/g, '0').replace(/[IL]/g, '1').replace(/[^0-9A-HJKMNP-TV-Z]/g, '').slice(0, 6)

/** Null for a mistyped code. An invite is good for a day ahead, and one from the last 12 hours is still understood. */
export function open(text: string, now: number): Meeting | null {
  const code = tidy(text)
  if (code.length !== 6) return null
  let packed = 0
  for (const letter of code) packed = packed * 32 + LETTERS.indexOf(letter)
  const value = Math.floor(packed / 256)
  if (check(value) !== packed % 256) return null
  const practice = SHARED[value >> 17], minutes = (value >> 12) & 31
  if (!practice || minutes < 1 || minutes > 30) return null
  const today = Math.floor(now / MINUTE)
  let ahead = ((value % TURN) - (today % TURN) + TURN) % TURN
  if (ahead >= TURN - DAY / 2) ahead -= TURN
  return ahead > DAY ? null : { practice, minutes, start: (today + ahead) * MINUTE }
}

/** Seconds since the shared start, while there is still at least half of it left to breathe. */
export const late = ({ start, minutes }: Meeting, now: number): number | null =>
  now < start + (minutes * MINUTE) / 2 ? Math.max(0, (now - start) / 1000) : null
