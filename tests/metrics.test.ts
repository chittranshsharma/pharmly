import { expect, it } from 'vitest'
import { segment, endingSoon, pendingCallback } from '@/app/[lang]/ops/metrics'
import { demo } from '@/lib/demo'
it('separates trial and subscription states even at expiry', () => {
  const active = { ...demo, disabled: false, closed: false, until: 101, trial: true }
  expect(segment(active, 100)).toBe('ongoing')
  expect(segment(active, 101)).toBe('ended')
  expect(segment({ ...active, trial: false }, 100)).toBe('subscribed')
  expect(segment({ ...active, trial: false }, 101)).toBe('lapsed')
  expect(segment({ ...active, disabled: true }, 100)).toBe('paused')
  expect(segment({ ...active, closed: true }, 100)).toBe('closed')
  expect(endingSoon(active, 100)).toBe(true)
  expect(endingSoon(active, 101)).toBe(false)
  expect(endingSoon({ ...active, until: 101 + 3 * 86400000 }, 100)).toBe(false)
  expect(endingSoon({ ...active, disabled: true }, 100)).toBe(false)
})
it('counts only open callbacks', () => {
  expect(pendingCallback({ type: 'Callback', state: 'open' })).toBe(true)
  expect(pendingCallback({ type: 'Support', state: 'open' })).toBe(false)
  expect(pendingCallback({ type: 'Callback', state: 'resolved' })).toBe(false)
})
