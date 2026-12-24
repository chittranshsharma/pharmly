import { beforeEach, it, expect, vi } from 'vitest'
import { newShop, type Account } from '../src/lib/model'
import { write } from '../src/lib/db'
import { getShop, updateShop } from '../src/lib/shops'
import { inventory } from '../src/lib/stock-server'
import { POST } from '../src/app/[lang]/dashboard/stock/update/route'

vi.hoisted(() => {
  vi.stubEnv('PHARMLY_LOCAL', '1')
  vi.stubEnv('DATABASE_URL', '')
  vi.stubEnv('VERCEL', '')
})
vi.mock('@/lib/auth', () => ({
  assertOrigin: async () => {},
  current: async () => account,
}))
const a = newShop('stock-a'),
  b = newShop('stock-b')
const account: Account = {
  id: 'owner',
  name: 'Demo',
  shopId: a.id,
  role: 'owner',
  mobile: '',
  email: '',
}
const file = new File(['Name,Stock\nA,2\nB,0'], 'list.csv')
const scope = inventory(a, account.id).scope
async function request(action: string, params: Record<string, string | File> = {}) {
  const data = new FormData()
  data.set('scope', scope)
  data.set('action', action)
  for (const [k, v] of Object.entries(params)) data.set(k, v)
  const res = await POST(
    new Request('http://localhost/en/dashboard/stock/update', {
      method: 'POST',
      body: data,
    }),
  )
  return res.json()
}
beforeEach(async () => {
  await write('shop:' + a.id, a)
  await write('shop:' + b.id, b)
  account.shopId = a.id
})
it('opens, signs, atomically commits an import and saves the mapping without storing an upload', async () => {
  const head = await request('columns', { file })
  expect(head.map.qty).toBe(1)
  const map = JSON.stringify(head.map)
  const review = await request('review', { file, map })
  expect(review.items).toHaveLength(2)
  expect((await getShop(a.id)).items).toHaveLength(0)
  const params = {
    file,
    map,
    token: JSON.stringify(review.token),
    confirm: 'yes',
  }
  const [first, replay] = await Promise.all([request('publish', params), request('publish', params)])
  expect(first.inventory.version).toBe(1)
  expect(replay.inventory.version).toBe(1)
  expect(first.inventory.history).toHaveLength(1)
  expect(first.inventory.history[0].receipt).toBeUndefined()
  expect((await request('columns', { file })).saved).toBe(true)
  const s = await getShop(a.id)
  expect(JSON.stringify(s)).not.toContain('list.csv')
  await expect(
    updateShop(a.id, (old) => {
      old.items = []
      throw Error('rollback')
    }),
  ).rejects.toThrow()
  expect((await getShop(a.id)).items).toHaveLength(2)
})
it('prevents cross-account writes, stale edits and thresholds outside Premium', async () => {
  const input = { name: 'A', version: '0', qty: '12' }
  account.shopId = b.id
  expect((await request('manual', input)).error).toBe('session')
  expect((await getShop(b.id)).items).toHaveLength(0)
  account.shopId = a.id
  expect((await request('manual', input)).inventory.version).toBe(1)
  expect((await request('manual', input)).error).toBe('stale')
  expect((await request('threshold', { version: '1', low: '4' })).error).toBe('locked')
  await updateShop(a.id, (s) => ({ ...s, tier: 'Premium' }))
  expect((await request('threshold', { version: '1', low: '4' })).inventory.low).toBe(4)
  expect((await request('recheck', { version: '1', ack: 'yes' })).inventory.checked).toBeGreaterThan(0)
})
it('joins large-file upload segments once, scoped to a single owner', async () => {
  const start = await request('segment', { file: new File(['Name,Stock\n'], 'header') })
  expect(start.id).toMatch(/^[a-f0-9]{32}$/)
  const body = { segment: start.id, file: new File(['ORS,11\n'], 'sample.csv') }
  expect((await request('columns', body)).map.qty).toBe(1)
  expect((await request('columns', body)).error).toBe('retry')
})
