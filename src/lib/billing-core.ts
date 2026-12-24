import { createHmac, timingSafeEqual } from 'node:crypto'
import { plans, type Tier, type Shop } from './model'

export type Order = {
  id: string
  shopId: string
  tier: Tier
  amount: number
  created: number
  policy: string
  state: 'pending' | 'paid' | 'failed' | 'refunded' | 'review'
  payment?: string
  paidAt?: number
  refundAt?: number
  approval?: { operator: string; at: number }
  refundState?: 'requested' | 'processed' | 'failed'
  renewal?: boolean
}
export type Payment = {
  id: string
  order_id: string
  status: string
  captured: boolean
  currency: string
  amount: number
  amount_refunded: number
}
type Term = { order: string; payment: string; tier: Tier; at: number; reversed: boolean }
type RecordShop = Shop & { terms?: Term[]; priorPaid?: { until: number; tier: Tier } }

export function yearLater(time: number) {
  // Anchor the anniversary in Asia/Kolkata. Feb 29 becomes Feb 28.
  const shift = 19800000
  const d = new Date(time + shift)
  const month = d.getUTCMonth()
  d.setUTCFullYear(d.getUTCFullYear() + 1)
  if (month !== d.getUTCMonth()) d.setUTCDate(0)
  return d.valueOf() - shift
}
export function eligible(shop: Shop, tier: Tier, seats: number) {
  return (
    !shop.closed &&
    shop.items.length <= plans[tier].limit &&
    shop.profile.layout < plans[tier].layouts &&
    (tier === 'Premium' || !seats)
  )
}
export function verifyHook(body: Buffer, signature: string, key: string) {
  return (
    !!key &&
    /^[a-f\d]{64}$/i.test(signature) &&
    timingSafeEqual(createHmac('sha256', key).update(body).digest(), Buffer.from(signature, 'hex'))
  )
}
export function applyPayment(shop: RecordShop, order: Order, p: Payment, now: number): RecordShop {
  const reversed = p.status === 'refunded' && p.amount_refunded === p.amount
  if (
    shop.id !== order.shopId ||
    p.order_id !== order.id ||
    p.currency !== 'INR' ||
    p.amount !== order.amount ||
    (!reversed && (shop.closed || !p.captured || p.status !== 'captured' || p.amount_refunded !== 0))
  )
    throw Error('mismatch')
  const terms = [...(shop.terms || [])]
  const i = terms.findIndex((t) => t.order === order.id || t.payment === p.id)
  if (i !== -1) {
    if (terms[i].order !== order.id || terms[i].payment !== p.id) throw Error('duplicate payment')
    if (!reversed || terms[i].reversed) return shop
    terms[i] = { ...terms[i], reversed: true }
  } else {
    terms.push({ order: order.id, payment: p.id, tier: order.tier, at: now, reversed })
    if (reversed) return { ...shop, terms }
  }
  const priorPaid =
    shop.priorPaid ??
    (!shop.terms?.length && !shop.trial ? { until: shop.until, tier: shop.tier } : undefined)
  let until = priorPaid?.until || 0
  let tier = priorPaid?.tier || shop.tier
  for (const t of terms) {
    if (t.reversed) continue
    until = yearLater(Math.max(until, t.at))
    tier = t.tier
  }
  return {
    ...shop,
    terms,
    priorPaid,
    until,
    tier,
    published: shop.published && shop.items.length <= plans[tier].limit,
    trial: false,
    reminders: tier !== 'Basic' && shop.reminders,
  }
}
