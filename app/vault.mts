// Copies of a person's progress. One plain copy for Android's own backup, one locked with a password.
import { restoreProgress } from './progress.mts'

// 'introduced' stays out, so a new phone offers its reminders again.
export const KEYS = ['preferences', 'rhythm', 'sessions', 'path', 'hasSelectedCharacter', 'savedRhythms', 'letterRead', 'flows', 'programme'] as const
export type Key = (typeof KEYS)[number]
export const LIMIT = 6_000_000
export const SHORTEST = 8
const ROUNDS = 600_000

export type Copy = { data: Partial<Record<(typeof KEYS)[number], string>>; saved: number; sessions: number; days: number }

const parse = (text: unknown): any => {
  try {
    return typeof text === 'string' && text.length <= LIMIT ? JSON.parse(text) : null
  } catch {
    return null
  }
}

export function pack(get: (key: string) => string | null, now: number): string {
  const data: Record<string, string> = {}
  for (const key of KEYS) {
    const value = get(key)
    if (value !== null) data[key] = value
  }
  return JSON.stringify({ app: 'pranatma', format: 1, saved: now, data })
}

/** Only known keys holding readable values come through. The player checks each value again as it loads. */
export function unpack(text: unknown): Copy | null {
  const file = parse(text)
  if (file?.app !== 'pranatma' || file.format !== 1 || typeof file.data !== 'object' || !file.data) return null
  const data: Copy['data'] = {}
  const values: Record<string, any> = {}
  for (const key of KEYS) {
    if (!Object.prototype.hasOwnProperty.call(file.data, key)) continue
    const value = parse(file.data[key])
    if (value === null) continue
    data[key] = file.data[key]
    values[key] = value
  }
  const path = restoreProgress(values.path ?? null)
  const sessions = Array.isArray(values.sessions) ? values.sessions.length : 0
  if (!path.character && !sessions) return null
  const saved = Number.isSafeInteger(file.saved) && file.saved > 0 && file.saved <= 8.64e15 ? file.saved : 0
  return { data, saved, sessions, days: path.active.length }
}

const encode = (bytes: Uint8Array) => {
  let text = ''
  for (let i = 0; i < bytes.length; i += 8192) text += String.fromCharCode(...bytes.subarray(i, i + 8192))
  return btoa(text)
}
const decode = (text: unknown): Uint8Array<ArrayBuffer> | null => {
  try {
    const raw = atob(String(text))
    const bytes = new Uint8Array(raw.length)
    for (let i = 0; i < raw.length; i++) bytes[i] = raw.charCodeAt(i)
    return bytes
  } catch {
    return null
  }
}
async function key(password: string, salt: Uint8Array<ArrayBuffer>, use: 'encrypt' | 'decrypt') {
  // The same password typed on another keyboard has to give the same key.
  const secret = await crypto.subtle.importKey('raw', new TextEncoder().encode(password.normalize('NFKC')), 'PBKDF2', false, ['deriveKey'])
  return crypto.subtle.deriveKey({ name: 'PBKDF2', hash: 'SHA-256', salt, iterations: ROUNDS }, secret, { name: 'AES-GCM', length: 256 }, false, [use])
}

export async function lock(text: string, password: string): Promise<string> {
  const salt = crypto.getRandomValues(new Uint8Array(16))
  const iv = crypto.getRandomValues(new Uint8Array(12))
  const sealed = await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, await key(password, salt, 'encrypt'), new TextEncoder().encode(text))
  return JSON.stringify({ app: 'pranatma', locked: 1, salt: encode(salt), iv: encode(iv), data: encode(new Uint8Array(sealed)) })
}

export const isLocked = (text: unknown): boolean => {
  const file = parse(text)
  return file?.app === 'pranatma' && file.locked === 1 && decode(file.salt)?.length === 16 && decode(file.iv)?.length === 12 && typeof file.data === 'string'
}

/** Null means a wrong password or a damaged file. The two cannot be told apart. */
export async function unlock(text: string, password: string): Promise<Copy | null> {
  if (!isLocked(text)) return null
  const file = JSON.parse(text)
  const [salt, iv, data] = [file.salt, file.iv, file.data].map(decode)
  if (!salt || !iv || !data) return null
  try {
    const open = await crypto.subtle.decrypt({ name: 'AES-GCM', iv }, await key(password, salt, 'decrypt'), data)
    return unpack(new TextDecoder().decode(open))
  } catch {
    return null
  }
}
