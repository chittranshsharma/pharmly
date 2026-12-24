import { it, expect } from 'vitest'
import { status, newShop, plans } from '@/lib/model'
it('gives 7 days Standard without publishing', () => {
  const s = newShop('abc')
  expect(s.tier).toBe('Standard')
  expect(s.trial).toBe(true)
  expect(s.until - Date.now()).toBeCloseTo(604800000, -2)
  expect(status(s)).toBe('draft')
  expect(plans[s.tier].price).toBe(2999)
})
it('keeps suspended shops off a printed link even when expired', () => {
  const s = { ...newShop('b'), slug: 'fresh', published: true, approved: true }
  expect(status(s, s.until - 1)).toBe('live')
  expect(status(s, s.until)).toBe('expired')
  s.held = true
  expect(status(s, s.until)).toBe('held')
})
it('never clobbers a competing claim', async () => {
  process.env.PHARMLY_LOCAL = '1'

  const { change, read } = await import('@/lib/db')
  await Promise.all([1, 2, 3].map((n) => change<number>('slug:test', (prev) => prev ?? n)))
  expect(await read('slug:test')).toBe(1)
})
