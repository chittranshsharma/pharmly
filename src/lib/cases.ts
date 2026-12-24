import { createHash, randomUUID } from 'node:crypto'
import { change, list, read, remove, write } from './db'
import { getShop, updateShop } from './shops'
import { ownerFor, revokeShop, purgeAccounts } from './auth'
import { newShop, status, type Shop, type Account } from './model'

export type Case = {
  id: string
  shopId?: string
  name: string
  mobile: string
  pharmacy: string
  district: string
  message: string
  type: string
  created: number
  state: 'open' | 'closed'
}
type Closure = { shopId: string; at: number }
type Decision = 'approve' | 'hold' | 'release'
export function identity(s: Shop) {
  return createHash('sha256')
    .update(JSON.stringify([s.id, s.slug, s.profile, s.held, s.approved, s.published, s.tier]))
    .digest('hex')
}
function permitted(actor: Account) {
  if (actor.role !== 'ops') throw Error('Restricted')
}
async function audit(actor: Account, id: string, action: string) {
  await write('decision:' + randomUUID(), { actor: actor.id, id, action, at: Date.now() })
}
export async function reviewShop(actor: Account, id: string, action: Decision, expected: string) {
  permitted(actor)
  if (!['approve', 'hold', 'release'].includes(action)) throw Error('Invalid action')
  if (
    action === 'release' &&
    (await list<Case>('case:')).some(
      ({ value: c }) => c.shopId === id && c.type === 'Delete' && c.state === 'open',
    )
  )
    throw Error('Deletion pending')
  await updateShop(id, (s) => {
    if (!s.slug || identity(s) !== expected) throw Error('Review changed')
    if (action === 'approve') {
      if (
        s.approved ||
        status(s) === 'held' ||
        !s.profile.name ||
        !s.profile.licences.length ||
        s.profile.licences.some((l) => !l.number || !l.expiry)
      )
        throw Error('Review unavailable')
      return { ...s, approved: true, published: false }
    }
    return { ...s, held: action === 'hold' }
  })
  await audit(actor, id, action)
}

export async function resolveCase(actor: Account, id: string, closeAccount: boolean) {
  permitted(actor)
  const record = await read<Case>('case:' + id)
  if (
    !record ||
    record.state !== 'open' ||
    record.id !== id ||
    closeAccount !== (record.type === 'Delete')
  )
    throw Error('Invalid request')
  if (closeAccount) {
    const shopId = record.shopId
    if (!shopId) throw Error('Shop required')
    const owner = await ownerFor(shopId)
    if (!owner || record.mobile !== owner.mobile) throw Error('Owner mismatch')
    await change<Shop>('shop:' + shopId, (s) => {
      if (!s || s.id !== shopId || !s.held) throw Error('Suspension required')
      return { ...s, closed: true, published: false, approved: false, reminders: false }
    })
    await revokeShop(shopId)
    await change<Closure>('closure:' + shopId, (old) => old || { shopId, at: Date.now() })
  }
  await change<Case>('case:' + id, (c) => c && { ...c, state: 'closed' })
  await audit(actor, id, closeAccount ? 'close-account' : 'resolve')
}

// Missing retention policy deliberately leaves records suspended. Keep the
// reserved address and accounting references separate from erased profiles.
export async function cleanClosures(now = Date.now()) {
  const configured = process.env.DATA_RETENTION_DAYS
  if (!configured || !/^\d{1,5}$/.test(configured)) return
  for (const {
    key,
    value: { shopId, at },
  } of await list<Closure>('closure:')) {
    if (!at || now - at < Number(configured) * 86400000) continue
    const s = await getShop(shopId)
    if (!s.closed) continue
    await purgeAccounts(shopId)
    for (const { key: caseKey, value } of await list<Case>('case:')) {
      if (value.shopId === shopId) await remove(caseKey)
    }
    for (const prefix of ['hospital:', 'hospital-stamp:', 'visits:']) await remove(prefix + shopId)
    for (const prefix of ['delivery:', 'checkout:']) {
      for (const entry of await list(prefix + shopId + ':')) await remove(entry.key)
    }
    await change<Shop>('shop:' + shopId, (old) => {
      if (!old?.closed) throw Error('Closure changed')
      return { ...newShop(shopId), closed: true, held: true, trial: false, until: 0, slug: s.slug }
    })
    await remove(key)
  }
}
