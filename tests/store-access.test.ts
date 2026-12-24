import { it, expect, vi, beforeEach } from 'vitest'
import { demo } from '@/lib/demo'
import { assertOrigin, requireAccount } from '@/lib/auth'
import { findShop, getShop, rate } from '@/lib/shops'
import { change } from '@/lib/db'
import { POST } from '@/app/[lang]/store/[slug]/metrics/route'
import { ownerShop } from '@/lib/storeOwner'

vi.mock('@/lib/auth', () => ({
  requireAccount: vi.fn(),
  assertOrigin: vi.fn(),
}))
vi.mock('@/lib/shops', () => ({
  getShop: vi.fn(),
  findShop: vi.fn(),
  rate: vi.fn(),
}))
vi.mock('@/lib/db', () => ({ change: vi.fn() }))

const a = {
  ...demo,
  id: 'private-a',
  slug: 'fictional-a',
  tier: 'Premium' as const,
}
const profile = {
  role: 'owner' as const,
  id: '1',
  shopId: a.id,
  name: 'Demo',
  mobile: '',
  email: '',
}
beforeEach(() => vi.resetAllMocks())
it('uses session ownership for previews and rejects staff and operators', async () => {
  vi.mocked(requireAccount).mockResolvedValue(profile)
  vi.mocked(getShop).mockResolvedValue(a)
  expect(await ownerShop('hi')).toEqual(a)
  expect(getShop).toHaveBeenCalledWith('private-a')
  for (const role of ['staff', 'ops'] as const) {
    vi.mocked(requireAccount).mockResolvedValue({ ...profile, role })
    await expect(ownerShop('en')).rejects.toThrow()
  }
  expect(getShop).toHaveBeenCalledTimes(1)
})
it('rejects cross-origin metrics, unknown payloads, stale matches and foreign tenants before writes', async () => {
  vi.mocked(findShop).mockResolvedValue(a)
  vi.mocked(rate).mockResolvedValue(true)
  const send = (event: object) => {
    const body = JSON.stringify(event)
    return POST(
      new Request('https://example.org/', {
        method: 'POST',
        body,
        headers: {
          'Content-Type': 'application/json',
          'Content-Length': String(Buffer.byteLength(body)),
        },
      }),
      { params: Promise.resolve({ lang: 'en', slug: a.slug }) },
    )
  }
  vi.mocked(assertOrigin).mockRejectedValueOnce(Error())
  expect((await send({ type: 'visit' })).status).toBe(403)
  expect((await send({ type: 'visit', shopId: 'private-b' })).status).toBe(400)
  expect((await send({ type: 'search', text: 'discard' })).status).toBe(400)
  expect((await send({ type: 'match', index: 0, version: a.version - 1 })).status).toBe(400)
  vi.mocked(rate).mockResolvedValueOnce(false)
  expect((await send({ type: 'visit' })).status).toBe(429)
  expect(change).not.toHaveBeenCalled()
  expect((await send({ type: 'match', index: 0, version: a.version })).status).toBe(204)
  expect(change).toHaveBeenCalledWith('visits:private-a', expect.any(Function))
})
