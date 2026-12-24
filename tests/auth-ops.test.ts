import { it, expect, vi, beforeAll, afterAll } from 'vitest'
import { newShop, type Account } from '../src/lib/model'
beforeAll(() => {
  vi.stubEnv('PHARMLY_LOCAL', '1')
  vi.stubEnv('VERCEL', '')
  vi.stubEnv('DATABASE_URL', '')
})
afterAll(() => vi.unstubAllEnvs())
const ops: Account = {
  id: 'operator',
  role: 'ops',
  shopId: 'ops',
  name: 'Fictional',
  mobile: '9000000153',
  email: '',
}
it('requires operator access, protects against stale reviews and keeps publication separate', async () => {
  const { reviewShop, identity } = await import('../src/lib/cases')
  const { write, read } = await import('../src/lib/db')
  const shop = { ...newShop('sample-test'), slug: 'independent' }
  shop.profile.name = 'Example'
  shop.profile.licences = [{ number: 'TEST', expiry: '2099-01-01', form: '20' }]
  await write('shop:' + shop.id, shop)
  await expect(
    reviewShop({ ...ops, role: 'owner' }, shop.id, 'approve', identity(shop)),
  ).rejects.toThrow()
  await expect(reviewShop(ops, shop.id, 'approve', 'stale')).rejects.toThrow()
  await reviewShop(ops, shop.id, 'approve', identity(shop))
  expect(await read('shop:' + shop.id)).toMatchObject({ approved: true, published: false })
})
it('purges only approved closures after the configured delay and reserves old slugs', async () => {
  const { cleanClosures } = await import('../src/lib/cases')
  const { write, read } = await import('../src/lib/db')
  const now = 1000000000
  const shop = { ...newShop('old'), slug: 'reserved', closed: true }
  shop.profile.name = 'Erase this profile'
  await write('shop:old', shop)
  await write('slug:reserved', 'old')
  await write('closure:old', { shopId: 'old', at: now })
  vi.stubEnv('DATA_RETENTION_DAYS', '')
  await cleanClosures(now + 4 * 86400000)
  expect(await read('shop:old')).toEqual(shop)
  vi.stubEnv('DATA_RETENTION_DAYS', '2')
  await cleanClosures(now + 86400000)
  expect(await read('shop:old')).toEqual(shop)
  await cleanClosures(now + 2 * 86400000)
  expect(await read('shop:old')).toMatchObject({ closed: true, profile: { name: '' } })
  expect(await read('slug:reserved')).toBe('old')
  expect(await read('shop:sample-test')).toMatchObject({ approved: true })
})
it('only recognizes explicit pharmacy classification messages', async () => {
  const { hospitalChoice } = await import('../src/lib/messages')
  expect(hospitalChoice('Hospital')).toBe(true)
  expect(hospitalChoice('अस्पताल')).toBe(true)
  expect(hospitalChoice('Retail')).toBe(false)
  expect(hospitalChoice('Hospital? What does that mean?')).toBeNull()
})
