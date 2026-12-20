type Pulse = 'single' | 'double'

interface Host extends Window {
  Android?: { pulse(name: string): void }
  pausePractice?: () => void
  handleBack?: () => boolean
}

// Third-party pages and app content cannot supply arbitrary vibration lengths.
export function pulse(host: Host, name: Pulse, strength: 'soft' | 'normal' | 'strong' = 'normal'): void {
  if (name !== 'single' && name !== 'double') return
  try {
    const scale = strength === 'soft' ? 0.5 : strength === 'strong' ? 2 : 1
    if (host.Android) host.Android.pulse(name + (scale === 1 ? '' : '-' + strength))
    else host.navigator.vibrate?.(name === 'double' ? [22 * scale, 60, 22 * scale] : [28 * scale])
  } catch {
    // Haptics are optional. Never interrupt the session for a missing capability.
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
