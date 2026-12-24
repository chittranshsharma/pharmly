import { randomUUID } from 'node:crypto'
import { change, list, read, write } from './db'
import { getShop, local, updateShop } from './shops'
import { plans, type Account, type Tier } from './model'
import { applyPayment, eligible, verifyHook, type Payment, type Order } from './billing-core'

export type { Order } from './billing-core'
export const policy = local ? 'local-test' : process.env.BILLING_TERMS_VERSION
export const refundDays = process.env.REFUND_DAYS ? Number(process.env.REFUND_DAYS) : undefined
export function canPay() {
  const e = process.env
  return (
    local ||
    !!(
      policy &&
      e.RAZORPAY_KEY_ID &&
      e.RAZORPAY_KEY_SECRET &&
      e.RAZORPAY_WEBHOOK_SECRET &&
      Number.isInteger(refundDays) &&
      refundDays! >= 0
    )
  )
}
const reference = (id: string) => /^[a-z]+_[a-zA-Z0-9]{1,60}$/.test(id)
const seats = async (id: string) => (await read<unknown[]>('team:' + id))?.length || 0

async function provider<T>(path: string, body?: unknown): Promise<T> {
  if (local || !canPay()) throw Error('Checkout disabled')
  const authorization = Buffer.from(
    process.env.RAZORPAY_KEY_ID + ':' + process.env.RAZORPAY_KEY_SECRET,
  ).toString('base64')
  const res = await fetch('https://api.razorpay.com/v1/' + path, {
    method: body ? 'POST' : 'GET',
    headers: { Authorization: 'Basic ' + authorization, 'Content-Type': 'application/json' },
    body: body ? JSON.stringify(body) : undefined,
    cache: 'no-store',
    signal: AbortSignal.timeout(9000),
    redirect: 'error',
  })
  if (!res.ok) throw Error('Payment service unavailable')
  return res.json() as Promise<T>
}

export async function ordersFor(shopId: string) {
  return (await list<Order>('order:'))
    .map((o) => o.value)
    .filter((o) => o.shopId === shopId)
    .sort((a, b) => b.created - a.created)
}

export async function createOrder(owner: Account, tier: Tier, token: string) {
  if (
    owner.role !== 'owner' ||
    !Object.hasOwn(plans, tier) ||
    !canPay() ||
    !policy ||
    !/^[-a-f0-9]{36}$/.test(token)
  )
    throw Error('Unavailable')
  const shop = await getShop(owner.shopId)
  if (!eligible(shop, tier, await seats(shop.id))) throw Error('Limit exceeded')
  const key = 'checkout:' + shop.id + ':' + token
  const nonce = randomUUID()
  const lock = await change<string>(key, (previous) => previous || nonce)
  if (lock !== nonce) {
    const retry = await read<Order>('order:' + lock)
    if (!retry || retry.shopId !== shop.id || retry.tier !== tier) throw Error('Refresh plan')
    return retry
  }
  const amount = plans[tier].price * 100
  const request = { amount, currency: 'INR', receipt: nonce, notes: { shopId: shop.id, tier } }
  const result = local
    ? { ...request, id: 'order_' + nonce.replaceAll('-', '') }
    : await provider<{ id: string; amount: number; currency: string; receipt: string }>(
        'orders',
        request,
      )
  if (
    !reference(result.id) ||
    result.amount !== amount ||
    result.currency !== 'INR' ||
    result.receipt !== nonce
  )
    throw Error('Order mismatch')
  const order: Order = {
    id: result.id,
    shopId: shop.id,
    tier,
    amount,
    created: Date.now(),
    policy,
    state: 'pending',
    renewal: !shop.trial,
  }
  await change<Order>('order:' + order.id, (old) => {
    if (old) throw Error('Duplicate provider reference')
    return order
  })
  await write(key, order.id)
  if (local) {
    const payment = {
      id: 'pay_' + nonce.replaceAll('-', ''),
      order_id: order.id,
      currency: 'INR',
      amount,
      amount_refunded: 0,
      captured: true,
      status: 'captured',
    }
    return reconcile(payment)
  }
  return order
}

async function patch(id: string, fn: (order: Order) => Order) {
  return (await change<Order>('order:' + id, (old) => {
    if (!old) throw Error('Order missing')
    return fn(old)
  }))!
}
async function reconcile(p: Payment) {
  if (!reference(p.id) || !reference(p.order_id)) throw Error('Invalid references')
  const order = await read<Order>('order:' + p.order_id)
  if (!order || p.amount !== order.amount || p.currency !== 'INR' || order.id !== p.order_id)
    throw Error('Invalid order')
  if (order.state === 'refunded') return order
  if (p.status === 'failed')
    return patch(order.id, (o) => (o.state === 'pending' ? { ...o, state: 'failed' } : o))
  if (!['captured', 'refunded'].includes(p.status)) return order
  if (order.payment && p.id !== order.payment) throw Error('Conflicting payment')
  const now = Date.now(),
    reversed = p.status === 'refunded' && p.amount_refunded === order.amount
  if (!reversed && p.captured !== true) throw Error('Capture required')
  if (order.state === 'paid' && !reversed && p.amount_refunded === 0) return order
  const count = await seats(order.shopId)
  const shop = await getShop(order.shopId)
  if (shop.closed || (!reversed && (!eligible(shop, order.tier, count) || p.amount_refunded !== 0))) {
    return patch(order.id, (o) =>
      o.state === 'refunded'
        ? o
        : {
            ...o,
            payment: p.id,
            paidAt: o.paidAt || now,
            state: reversed ? 'refunded' : 'review',
            ...(reversed ? { refundAt: now, refundState: 'processed' } : {}),
          },
    )
  }
  // The term and its unique payment ID live in the same locked row. If an
  // order update is interrupted, replay can safely finish the receipt.
  await updateShop(shop.id, (s) => {
    if (!reversed && !eligible(s, order.tier, count)) throw Error('Plan limit exceeded')
    return applyPayment(s, order, p, now)
  })
  return patch(order.id, (o) => {
    if (o.state === 'refunded') return o
    if (o.payment && o.payment !== p.id) throw Error('Conflicting payment')
    const paid = { ...o, payment: p.id, paidAt: o.paidAt || now }
    return reversed
      ? { ...paid, state: 'refunded', refundAt: now, refundState: 'processed' }
      : { ...paid, state: 'paid' }
  })
}

export async function webhook(bytes: Buffer, signature: string) {
  if (local || !canPay() || !verifyHook(bytes, signature, process.env.RAZORPAY_WEBHOOK_SECRET || ''))
    return false
  const data = JSON.parse(bytes.toString('utf8'))
  if (
    !['payment.captured', 'payment.failed', 'order.paid', 'refund.processed', 'refund.failed'].includes(
      data.event,
    )
  )
    return true
  const id = data.payload?.payment?.entity?.id || data.payload?.refund?.entity?.payment_id
  if (typeof id !== 'string' || !reference(id)) return false
  const p = await provider<Payment>('payments/' + id)
  const reported = data.payload?.payment?.entity
  if (p.id !== id || (reported?.order_id && reported.order_id !== p.order_id))
    throw Error('Payment mismatch')
  if (data.event === 'payment.captured' && p.status === 'authorized') throw Error('Awaiting capture')
  const order = await reconcile(p)
  if (data.event === 'refund.failed' && order.payment === p.id)
    await patch(order.id, (o) => (o.state === 'refunded' ? o : { ...o, refundState: 'failed' }))
  return true
}

export function refundEligibility(order: Order, now = Date.now()) {
  if (order.refundState === 'requested') return 'unavailable'
  if (order.state === 'review') return 'review'
  if (order.state !== 'paid') return 'unavailable'
  if (
    order.renewal ||
    !order.paidAt ||
    refundDays === undefined ||
    now > order.paidAt + refundDays * 86400000
  )
    return 'review'
  return 'first-term'
}

// Only a recorded operator decision can initiate a return. Provider processing
// is tracked independently and never inferred from a checkout redirect.
export async function requestRefund(operator: Account, id: string) {
  if (operator.role !== 'ops' || !reference(id) || !canPay()) return false
  let claimed = false
  const order = await patch(id, (o) => {
    if (!o.payment || refundEligibility(o) === 'unavailable') return o
    claimed = true
    return { ...o, approval: { operator: operator.id, at: Date.now() }, refundState: 'requested' }
  })
  if (!claimed || !order.payment) return false
  if (local) {
    await reconcile({
      id: order.payment,
      order_id: id,
      currency: 'INR',
      amount: order.amount,
      amount_refunded: order.amount,
      captured: true,
      status: 'refunded',
    })
    return true
  }
  try {
    const out = await provider<{ payment_id: string; amount: number; status: string }>(
      'payments/' + order.payment + '/refund',
      { amount: order.amount, speed: 'normal' },
    )
    if (out.payment_id !== order.payment || out.amount !== order.amount || out.status === 'failed')
      throw Error('Refund failed')
    return true
  } catch {
    // A timeout may follow a successful provider request. Require reconciliation
    // before any operator can retry the refund.
    await patch(id, (o) => (o.state === 'refunded' ? o : { ...o, state: 'review' }))
    return false
  }
}

export async function reviewPending(now = Date.now()) {
  if (local || !canPay()) return
  const pending = (await list<Order>('order:'))
    .map((o) => o.value)
    .filter((o) => (o.state === 'pending' && now - o.created > 3600000) || o.refundState === 'requested')
  for (const order of pending.slice(0, 10)) {
    try {
      const response = await provider<{ items: Payment[] }>('orders/' + order.id + '/payments')
      for (const p of response.items) if (p.order_id === order.id) await reconcile(p)
      if (now - order.created > 86400000)
        await patch(order.id, (o) => (o.state === 'pending' ? { ...o, state: 'review' } : o))
    } catch {
      await patch(order.id, (o) => (o.state === 'pending' ? { ...o, state: 'review' } : o))
    }
  }
}
