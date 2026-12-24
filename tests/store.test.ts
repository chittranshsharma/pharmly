import { expect, it } from 'vitest'
import { newShop } from '../src/lib/model'
import {
  publicItem,
  matches,
  late,
  eligibleLayout,
  appearance,
  foreground,
  publicState,
} from '../src/lib/store'
import { increment, aggregate, token, dayNumber } from '../src/lib/storeMetrics'

const now = Date.parse('2026-12-24T12:00:00+05:30')
const item = {
  name: 'ORS mix',
  pack: '21 g',
  maker: 'Demo labs',
  qty: 923,
  ptr: 3500,
  ptc: 4000,
}
const one = {
  ...newShop('one'),
  slug: 'shop-a',
  published: true,
  approved: true,
  until: now + 1,
  items: [item],
}
it('strips quantities, unexpected fields, retail prices and incomplete hospital prices', () => {
  const row = publicItem({ ...item, ...{ private: 'never' } }, false)
  expect(row).toEqual({
    name: 'ORS mix',
    pack: '21 g',
    maker: 'Demo labs',
    availability: 'in',
  })
  expect(publicItem({ ...item, qty: 0, ptc: null }, true)).toEqual({
    ...row,
    availability: 'out',
  })
  expect(publicItem({ ...item, qty: null, ptr: -1 }, true)).toEqual({
    ...row,
    availability: 'unknown',
  })
  expect(publicItem(item, true).prices).toEqual([3500, 4000])
})
it('matches bounded, case-insensitive words without dropping strength or maker', () => {
  const row = publicItem(item, false)
  expect(matches(row, '  MIx  labs 21 ')).toBe(true)
  expect(matches(row, 'mix 200')).toBe(false)
  expect(matches(row, ' '.repeat(100) + 'junk')).toBe(false)
})
it('warns after 14 full days, distinguishes unconfirmed lists', () => {
  expect(late(0, now)).toBe(false)
  expect(late(now - 14 * 86400000 + 1, now)).toBe(false)
  expect(late(now - 14 * 86400000, now)).toBe(true)
})
it('checks live status on each access and gives holds precedence', () => {
  expect(publicState(null, now)).toBe('hidden')
  expect(publicState(one, now)).toBe('live')
  expect(publicState({ ...one, published: false }, now)).toBe('hidden')
  expect(publicState({ ...one, approved: false }, now)).toBe('hidden')
  expect(publicState(one, now + 1)).toBe('expired')
  expect(publicState({ ...one, closed: true }, now + 1)).toBe('hidden')
  expect(publicState({ ...one, held: true }, now + 1)).toBe('hidden')
  expect(publicState({ ...one, until: now + 2 }, now + 1)).toBe('live')
})
it('restricts layout and colour changes at the write boundary', () => {
  expect(eligibleLayout('Basic', 2)).toBe(0)
  expect(eligibleLayout('Standard', 5)).toBe(5)
  expect(eligibleLayout('Premium', 11)).toBe(11)
  expect(appearance(one, '6', '#112233')).toBeNull()
  expect(appearance(one, '2', 'url(foo)')).toBeNull()
  expect(appearance({ ...one, tier: 'Basic' }, '1', '#123456')?.profile.color).toBe(one.profile.color)
  expect(foreground('#ffffff')).toBe('#000000')
  expect(foreground('#154ce5')).toBe('#ffffff')
})
it('records aggregate metrics for one tenant and current inventory only', () => {
  const premium = { ...one, tier: 'Premium' as const }
  const event = { type: 'match', index: 0, version: one.version }
  expect(increment(null, one, event, now)).toBeNull()
  expect(increment(null, { ...premium, id: 'b', version: 1 }, event, now)).toBeNull()
  expect(increment(null, premium, event, now + 1)).toBeNull()
  expect(increment(null, premium, { ...event, query: 'never' }, now)).toBeNull()
  expect(token(one.id, item)).not.toBe(token('two', item))
  const first = increment(null, premium, event, now)!
  expect(JSON.stringify(first)).not.toContain(item.name)
  expect(aggregate(first, premium, now).top).toHaveLength(0)
  const more = increment(increment(first, premium, event, now), premium, event, now)!
  const all = increment(more, premium, { type: 'visit' }, now)!
  expect(aggregate(all, premium, now).visits).toBe(1)
  expect(aggregate(all, premium, now).top[0]?.count).toBe(3)
  expect(aggregate(all, one, now).top).toHaveLength(0)
  expect(aggregate(all, { ...premium, id: 'b' }, now).top).toHaveLength(0)
  expect(aggregate(all, premium, now + 30 * 86400000).visits).toBe(0)
  expect(dayNumber(Date.parse('2026-12-23T18:29:59Z'))).toBe(dayNumber(now) - 1)
})
