import { it, expect } from 'vitest'
import { createHmac } from 'node:crypto'
import { newShop } from '../src/lib/model'
import { yearLater, eligible, verifyHook, applyPayment, type Order } from '../src/lib/billing-core'
const now = Date.parse('2024-02-29T05:00:00+05:30')
const order: Order = {
  id: 'order_a',
  shopId: 'shop_a',
  tier: 'Basic',
  amount: 149900,
  state: 'pending',
  created: now,
  policy: 'test',
}
const payment = {
  id: 'pay_a',
  order_id: order.id,
  status: 'captured',
  captured: true,
  currency: 'INR',
  amount: 149900,
  amount_refunded: 0,
}

it('authenticates the original webhook bytes', () => {
  const body = Buffer.from('{"id":1}')
  const signature = createHmac('sha256', 'secret').update(body).digest('hex')
  expect(verifyHook(body, signature, 'secret')).toBe(true)
  expect(verifyHook(Buffer.from('{"id":2}'), signature, 'secret')).toBe(false)
  expect(verifyHook(body, '', 'secret')).toBe(false)
})
it('rejects wrong tenant, amount, currency, order and missing capture', () => {
  expect(() => applyPayment(newShop('shop_b'), order, payment, now)).toThrow()
  for (const invalid of [
    { currency: 'USD' },
    { amount: 1499 },
    { order_id: 'order_b' },
    { captured: false },
  ]) {
    expect(() => applyPayment(newShop('shop_a'), order, { ...payment, ...invalid }, now)).toThrow()
  }
})
it('activates exactly once without publishing, handles leap years and refunds', () => {
  const first = applyPayment(newShop('shop_a'), order, payment, now)
  expect(first.until).toBe(Date.parse('2025-02-28T05:00:00+05:30'))
  expect(first.published).toBe(false)
  expect(applyPayment(first, order, payment, now + 1).until).toBe(first.until)
  const second = applyPayment(
    first,
    { ...order, id: 'order_b' },
    { ...payment, id: 'pay_b', order_id: 'order_b' },
    now + 1000,
  )
  expect(second.until).toBe(yearLater(first.until))
  const reversed = applyPayment(
    second,
    order,
    { ...payment, status: 'refunded', amount_refunded: 149900 },
    now + 2000,
  )
  expect(reversed.until).toBe(yearLater(now + 1000))
  expect(applyPayment(reversed, order, payment, now + 4000).until).toBe(reversed.until)
})
it('blocks downgrades that exceed plan limits and late activation of closed shops', () => {
  const shop = newShop('shop_a')
  expect(eligible({ ...shop, items: new Array(5001) }, 'Basic', 0)).toBe(false)
  expect(eligible(shop, 'Standard', 1)).toBe(false)
  expect(() => applyPayment({ ...shop, closed: true }, order, payment, now)).toThrow()
})
it('respects an existing paid term on migration, expires from the date of capture and disables Basic reminders', () => {
  const shop = { ...newShop('shop_a'), trial: false, until: now + 1000, reminders: true }
  const renewal = applyPayment(shop, order, payment, now)
  expect(renewal.until).toBe(yearLater(shop.until))
  expect(renewal.reminders).toBe(false)
  expect(applyPayment({ ...shop, until: now - 5000 }, order, payment, now).until).toBe(yearLater(now))
})
it('does not resubmit a refund while the provider outcome is unknown', async () => {
  const { refundEligibility } = await import('../src/lib/billing')
  expect(refundEligibility({ ...order, state: 'review', refundState: 'requested' })).toBe('unavailable')
})
