type Strength = 'soft' | 'normal' | 'strong'

interface Host extends Window {
  Android?: { pulse(name: string): boolean | void }
  pausePractice?: () => void
  handleBack?: () => boolean
}

// Vibration and silence in milliseconds. Android has its own richer patterns in Touch.java.
const patterns = new Map([
  ['inhale', [45, 90, 60, 90, 80]],
  ['hold', [50, 110, 35]],
  ['exhale', [80, 90, 60, 90, 45]],
  ['pause', [45]],
  ['step', [45]],
  ['turn', [55, 110, 55]],
  ['complete', [60, 130, 80]],
  // A new shield. Each tier adds one light step before the landing.
  ['bronze', [22, 178, 60]],
  ['silver', [20, 160, 26, 174, 66]],
  ['gold', [18, 142, 22, 158, 28, 172, 78]],
  ['tap', [30]],
  ['tick', [14]],
  ['notch', [24]],
])
const scales = { soft: 0.6, normal: 1, strong: 1.6 }

/**
 * Plays a named pattern, or 'stop'. Callers cannot supply vibration lengths.
 * Returns false when the device is known not to vibrate.
 */
export function pulse(host: Host, name: string, strength: Strength = 'normal', character?: string | null): boolean {
  const pattern = patterns.get(name)
  if (!pattern && name !== 'stop') return false
  try {
    if (host.Android) {
      const breath = name === 'inhale' || name === 'exhale'
      const who = breath && character && /^[a-z]+$/.test(character) ? ':' + character : ''
      const level = pattern && (strength === 'soft' || strength === 'strong') ? '-' + strength : ''
      return host.Android.pulse(name + who + level) !== false
    }
    if (!host.navigator.vibrate) return false
    const scale = scales[strength] ?? 1
    return host.navigator.vibrate(pattern ? pattern.map((ms, i) => (i % 2 ? ms : Math.round(ms * scale))) : 0) !== false
  } catch {
    // Haptics are optional. Never interrupt the session for a missing capability.
    return false
  }
}

/** The native host calls these two callbacks from Activity lifecycle methods. */
export function bindLifecycle(host: Host, pause: () => void, back: () => boolean): () => void {
  const visibility = () => {
    if (host.document.hidden) pause()
  }
  host.pausePractice = pause
  host.handleBack = back
  host.addEventListener('blur', pause)
  host.addEventListener('pagehide', pause)
  host.document.addEventListener('visibilitychange', visibility)
  return () => {
    host.removeEventListener('blur', pause)
    host.removeEventListener('pagehide', pause)
    host.document.removeEventListener('visibilitychange', visibility)
    if (host.pausePractice === pause) delete host.pausePractice
    if (host.handleBack === back) delete host.handleBack
  }
}
