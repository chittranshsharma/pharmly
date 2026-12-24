import { createHash } from 'node:crypto'
import type { Shop, Item } from './model'
import { publicState } from './store'

type Daily = { visits: number; matches: Record<string, number> }
export function canRead(shop: Shop, now = Date.now()) {
  return shop.tier !== 'Basic' && shop.until > now && !shop.closed
}
export type Counts = Record<string, Daily>
export const dayNumber = (time: number) => Math.floor((time + 19800000) / 86400000)
export const countKey = (id: string) => 'visits:' + id
export function token(id: string, { name, maker, pack }: Item) {
  return createHash('sha256')
    .update(JSON.stringify([id, name, maker, pack]))
    .digest('base64url')
}
function recent(counts: Counts | null, now: number): Counts {
  return Object.fromEntries(
    Object.entries(counts ?? {}).filter(([key]) => +key > dayNumber(now) - 30 && +key <= dayNumber(now)),
  )
}
export function increment(
  counts: Counts | null,
  shop: Shop,
  event: unknown,
  now = Date.now(),
): Counts | null {
  if (
    shop.tier === 'Basic' ||
    publicState(shop, now) !== 'live' ||
    shop.slug === 'sample' ||
    !event ||
    typeof event !== 'object' ||
    !('type' in event)
  )
    return null
  const next = recent(counts, now)
  const key = dayNumber(now)
  const old = next[key] ?? { visits: 0, matches: {} }
  const fields = Object.keys(event).sort().join()
  if (event.type === 'visit' && fields === 'type') {
    next[key] = { ...old, visits: old.visits + 1 }
  } else if (
    event.type === 'match' &&
    shop.tier === 'Premium' &&
    fields === 'index,type,version' &&
    'index' in event &&
    'version' in event &&
    event.version === shop.version &&
    typeof event.index === 'number' &&
    Number.isInteger(event.index) &&
    shop.items[event.index]
  ) {
    const id = token(shop.id, shop.items[event.index])
    next[key] = {
      ...old,
      matches: { ...old.matches, [id]: (old.matches[id] ?? 0) + 1 },
    }
  } else return null
  return next
}
export function aggregate(counts: Counts | null, shop: Shop, now = Date.now()) {
  const sums = new Map<string, number>()
  let visits = 0,
    today = 0,
    week = 0
  for (const [day, value] of Object.entries(recent(counts, now))) {
    visits += value.visits
    if (+day === dayNumber(now)) today = value.visits
    if (+day > dayNumber(now) - 7) week += value.visits
    if (shop.tier === 'Premium')
      for (const [id, n] of Object.entries(value.matches)) sums.set(id, (sums.get(id) ?? 0) + n)
  }
  const top = sums.size
    ? shop.items
        .map((item) => ({ item, count: sums.get(token(shop.id, item)) ?? 0 }))
        .filter((row) => row.count >= 3)
        .sort((a, b) => b.count - a.count)
        .slice(0, 10)
    : []
  return { visits, today, week, top }
}
