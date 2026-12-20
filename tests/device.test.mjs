import assert from 'node:assert/strict'
import test from 'node:test'
import { pulse, bindLifecycle } from '../packages/device/browser.ts'

test('only named pulses cross the Android boundary and the browser never duplicates them', () => {
  const calls = []
  const host = {
    Android: { pulse: (p) => calls.push(p) },
    navigator: { vibrate: () => calls.push('web') },
  }
  pulse(host, 'single')
  pulse(host, 'double')
  pulse(host, '[9999999]')
  assert.deepEqual(calls, ['single', 'double'])
})

test('browser vibration gets a bounded pattern, absent or denied vibration is harmless', () => {
  const calls = []
  pulse({ navigator: { vibrate: (p) => calls.push(p) } }, 'double')
  assert.deepEqual(calls, [[22, 60, 22]])
  pulse({ navigator: {} }, 'single')
  pulse(
    {
      navigator: {},
      Android: {
        pulse() {
          throw new Error('denied')
        },
      },
    },
    'single',
  )
})

test('native pause, lost focus, pagehide and hidden documents pause without auto-resume', () => {
  const host = Object.assign(new EventTarget(), { document: new EventTarget() })
  let count = 0
  const unbind = bindLifecycle(
    host,
    () => count++,
    () => true,
  )
  host.pausePractice()
  assert.equal(host.handleBack(), true)
  host.dispatchEvent(new Event('blur'))
  host.dispatchEvent(new Event('pagehide'))
  host.document.hidden = true
  host.document.dispatchEvent(new Event('visibilitychange'))
  host.document.hidden = false
  host.document.dispatchEvent(new Event('visibilitychange'))
  assert.equal(count, 4)
  unbind()
  host.dispatchEvent(new Event('blur'))
  assert.equal(count, 4)
  assert.equal(host.pausePractice, undefined)
})
test('light and strong vibration use bounded single and double cues', () => {
  const names = [],
    calls = []
  const native = { Android: { pulse: (p) => names.push(p) } }
  const browser = { navigator: { vibrate: (p) => calls.push(p) } }
  for (const level of ['soft', 'strong']) {
    pulse(native, 'single', level)
    pulse(browser, 'double', level)
  }
  assert.deepEqual(names, ['single-soft', 'single-strong'])
  assert.deepEqual(calls, [
    [11, 60, 11],
    [44, 60, 44],
  ])
})
