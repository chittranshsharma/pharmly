import { eligible } from './billing-core'
import { plans, type Account, type Shop, type Tier } from './model'

export function revision(s: Shop) {
  return [s.adminVersion || 0, s.tier, s.until, s.trial].join('/')
}
export function editShop(
  s: Shop,
  actor: Account,
  target: Account,
  input: { action: string; version: string; tier: string; days: string },
  seats: number,
  now: number,
): Shop {
  if (
    actor.role !== 'ops' ||
    target.role === 'ops' ||
    s.id !== target.shopId ||
    s.closed ||
    revision(s) !== input.version
  )
    throw Error('stale')
  const { action, days, tier } = input
  const next = { ...s, adminVersion: (s.adminVersion || 0) + 1 }
  if (action === 'disable' || action === 'enable') {
    const disabled = action === 'disable'
    if (target.role === 'owner') {
      if (!!s.disabled === disabled) throw Error('stale')
      next.disabled = disabled
      next.accessVersion = (s.accessVersion || 0) + 1
    } else {
      const previous = s.staffAccess?.[target.id]
      if (!!previous?.disabled === disabled) throw Error('stale')
      next.staffAccess = {
        ...s.staffAccess,
        [target.id]: { disabled, version: (previous?.version || 0) + 1 },
      }
    }
  } else if (action === 'extend') {
    if (!s.trial || !/^\d{1,3}$/.test(days) || Number(days) < 1 || Number(days) > 365)
      throw Error('invalid')
    next.until = Math.max(s.until, now) + Number(days) * 86400000
  } else if (action === 'plan' || action === 'grant') {
    if (!Object.hasOwn(plans, tier) || !eligible(s, tier as Tier, seats)) throw Error('limits')
    next.tier = tier as Tier
    if (action === 'grant') {
      if (!s.trial && s.until > now) throw Error('invalid')
      next.trial = false
      next.until = now + 365 * 86400000
    } else if (s.tier === tier) throw Error('invalid')
  } else throw Error('invalid')
  next.adminHistory = [
    ...(s.adminHistory || []),
    {
      actor: actor.id,
      target: target.id,
      at: now,
      action,
      before: revision(s),
      after: revision(next),
    },
  ].slice(-100)
  return next
}
