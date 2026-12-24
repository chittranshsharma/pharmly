import { afterAll, beforeAll, expect, it, vi } from 'vitest'
import { createHmac } from 'node:crypto'
import { newShop } from '../src/lib/model'
import type { Order } from '../src/lib/billing-core'

// Use the in-memory repository, but exercise the real provider boundaries
// against fixtures. No request is allowed to leave the test process.
vi.mock('../src/lib/shops', async (load) => {
  const shops = await load<typeof import('../src/lib/shops')>()
  return { ...shops, local: false }
})
const request = vi.fn()
beforeAll(() => {
  vi.stubGlobal('fetch', request)
  vi.stubEnv('PHARMLY_LOCAL', '1')
  vi.stubEnv('DATABASE_URL', '')
  vi.stubEnv('VERCEL', '')
  vi.stubEnv('RAZORPAY_KEY_ID', 'synthetic')
  vi.stubEnv('RAZORPAY_KEY_SECRET', 'synthetic')
  vi.stubEnv('RAZORPAY_WEBHOOK_SECRET', 'synthetic')
  vi.stubEnv('BILLING_TERMS_VERSION', 'fixture')
  vi.stubEnv('REFUND_DAYS', '5')
  vi.stubEnv('WHATSAPP_PHONE_ID', '123')
  vi.stubEnv('WHATSAPP_APP_SECRET', 'synthetic')
})
afterAll(() => {
  vi.unstubAllEnvs()
  vi.unstubAllGlobals()
})

const sign = (payload: Buffer) => createHmac('sha256', 'synthetic').update(payload).digest('hex')
it('checks the provider record, applies a later capture once, ignores a late failure and reverses a refund once', async () => {
  const { write, read } = await import('../src/lib/db')
  const { getShop } = await import('../src/lib/shops')
  const { webhook } = await import('../src/lib/billing')
  const order: Order = {
    id: 'order_001',
    tier: 'Standard',
    amount: 299900,
    shopId: 'tenant1',
    policy: 'fixture',
    created: Date.now(),
    state: 'pending',
  }
  const p = {
    id: 'pay_100',
    order_id: order.id,
    status: 'captured',
    amount: order.amount,
    captured: true,
    amount_refunded: 0,
    currency: 'INR',
  }
  const shop = newShop(order.shopId)
  await write('shop:' + order.shopId, shop)
  await write('order:' + order.id, order)
  const hook = (event: string) =>
    Buffer.from(JSON.stringify({ event, payload: { payment: { entity: { id: p.id } } } }))
  const fire = (event: string, details: typeof p) => {
    const bytes = hook(event)
    request.mockResolvedValueOnce(Response.json(details))
    return webhook(bytes, sign(bytes))
  }
  expect(await webhook(hook('payment.captured'), '0'.repeat(64))).toBe(false)
  expect(request).not.toHaveBeenCalled()
  await expect(fire('payment.captured', { ...p, amount: 1 })).rejects.toThrow()
  expect(await getShop(shop.id)).toEqual(shop)
  const failure = { ...p, status: 'failed', captured: false }
  expect(await fire('payment.failed', failure)).toBe(true)
  expect(await read('order:' + order.id)).toMatchObject({ state: 'failed' })
  expect(await fire('payment.captured', p)).toBe(true)
  const paid = await getShop(shop.id)
  expect(paid.trial).toBe(false)
  expect(paid.published).toBe(false)
  await fire('order.paid', p)
  await fire('payment.failed', failure)
  expect(await getShop(shop.id)).toEqual(paid)
  const reversal = { ...p, status: 'refunded', amount_refunded: order.amount }
  await fire('refund.processed', reversal)
  await fire('refund.processed', reversal)
  await fire('payment.captured', p)
  expect((await getShop(shop.id)).until).toBe(0)
  expect(await read('order:' + order.id)).toMatchObject({ state: 'refunded' })
})
it('accepts a signed owner classification only as a private draft and rejects replay', async () => {
  const { POST } = await import('../src/app/api/hooks/whatsapp/route')
  const { write, read } = await import('../src/lib/db')
  const { createHash } = await import('node:crypto')
  const mobile = '9000210000'
  const shop = newShop('tenant2')
  await write('shop:' + shop.id, shop)
  await write('member:' + createHash('sha256').update(mobile).digest('hex'), {
    profile: { shopId: shop.id, role: 'owner', mobile },
  })
  const now = Math.floor(Date.now() / 1000)
  const fire = (body: string, timestamp: number, valid = true) => {
    const value = {
      metadata: { phone_number_id: '123' },
      messages: [{ type: 'text', text: { body }, from: '91' + mobile, timestamp }],
    }
    const bytes = Buffer.from(
      JSON.stringify({
        object: 'whatsapp_business_account',
        entry: [{ changes: [{ field: 'messages', value }] }],
      }),
    )
    return POST(
      new Request('https://example.invalid/api/hooks/whatsapp', {
        method: 'POST',
        headers: { 'x-hub-signature-256': 'sha256=' + (valid ? sign(bytes) : 'forged') },
        body: bytes.toString(),
      }),
    )
  }
  expect((await fire('Hospital', now, false)).status).toBe(403)
  expect(await read('hospital:' + shop.id)).toBeNull()
  expect((await fire('Hospital', now)).status).toBe(200)
  expect(await read('hospital:' + shop.id)).toBe(true)
  expect(await read('shop:' + shop.id)).toEqual(shop)
  await fire('retail', now - 5)
  expect(await read('hospital:' + shop.id)).toBe(true)
})
