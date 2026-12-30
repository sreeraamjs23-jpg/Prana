import assert from 'node:assert/strict'
import test from 'node:test'
import { pulse, bindLifecycle } from '../packages/device/browser.ts'

test('only named patterns cross the Android boundary and the browser never duplicates them', () => {
  const calls = []
  const host = {
    Android: { pulse: (p) => { calls.push(p) } },
    navigator: { vibrate: () => calls.push('web') },
  }
  assert.equal(pulse(host, 'inhale'), true)
  assert.equal(pulse(host, 'exhale', 'strong', 'giant'), true)
  pulse(host, 'inhale', 'normal', '[9999]')
  pulse(host, 'hold', 'soft', 'spark')
  pulse(host, 'pause', 'loudest')
  pulse(host, 'stop', 'strong')
  for (const bad of ['[9999999]', 'single', 'constructor', '', null]) assert.equal(pulse(host, bad), false)
  assert.deepEqual(calls, ['inhale', 'exhale:giant-strong', 'inhale', 'hold-soft', 'pause', 'stop'])
})

test('browser vibration stays bounded at every strength, and absence or denial is harmless', () => {
  const calls = []
  const browser = { navigator: { vibrate: (p) => calls.push(p) } }
  const names = ['inhale', 'hold', 'exhale', 'pause', 'step', 'turn', 'complete', 'tap', 'tick', 'notch']
  const total = (p) => p.reduce((a, b) => a + b, 0)
  for (const name of names) for (const level of ['soft', 'normal', 'strong']) assert.equal(pulse(browser, name, level), true)
  for (const p of calls) {
    assert.ok(p.every((n) => Number.isInteger(n) && n > 0 && n <= 130), String(p))
    assert.ok(total(p) <= 1000)
  }
  for (let i = 0; i < calls.length; i += 3) assert.ok(calls[i][0] < calls[i + 1][0] && calls[i + 1][0] < calls[i + 2][0])
  const [rise, , fall] = [0, 3, 6].map((i) => calls[i + 1])
  assert.deepEqual(rise, [...fall].reverse())
  pulse(browser, 'stop')
  assert.equal(calls.at(-1), 0)
  assert.equal(pulse({ navigator: {} }, 'inhale'), false)
  assert.equal(pulse({ navigator: { vibrate: () => false } }, 'inhale'), false)
  assert.equal(pulse({ navigator: {}, Android: { pulse: () => false } }, 'inhale'), false)
  assert.equal(pulse({ navigator: {}, Android: { pulse() { throw new Error('denied') } } }, 'inhale'), false)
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
