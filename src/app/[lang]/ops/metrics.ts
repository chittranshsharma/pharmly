import type { Shop } from '@/lib/model'

export function segment(shop: Pick<Shop, 'trial' | 'until' | 'closed' | 'disabled'>, now: number) {
  if (shop.closed) return 'closed'
  if (shop.disabled) return 'paused'
  if (shop.until <= now) return shop.trial ? 'ended' : 'lapsed'
  return shop.trial ? 'ongoing' : 'subscribed'
}
export function endingSoon(shop: Shop, now: number) {
  return segment(shop, now) === 'ongoing' && shop.until <= now + 3 * 86400000
}
export function pendingCallback(c: { type: string; state: string }) {
  return c.type === 'Callback' && c.state === 'open'
}
