import { change, read } from './db'
import { demo } from './demo'
import type { Shop } from './model'
export { local } from './db'
export async function getShop(id: string): Promise<Shop> {
  const s = await read<Shop>('shop:' + id)
  if (!s || s.id !== id) throw Error('Store missing')
  return s
}
export async function updateShop(id: string, fn: (s: Shop) => Shop): Promise<Shop> {
  return (await change<Shop>('shop:' + id, (s) => {
    if (!s || s.id !== id || s.closed) throw Error('Unavailable')
    const result = fn(s)
    if (result.id !== id) throw Error('Invalid change')
    return result
  }))!
}
export async function findShop(slug: string) {
  if (slug === 'sample') return demo
  if (!/^[a-z0-9][a-z0-9-]{2,39}$/.test(slug)) return null
  const id = await read<string>('slug:' + slug)
  if (!id) return null
  const s = await read<Shop>('shop:' + id)
  return s?.slug === slug ? s : null
}
export async function rate(key: string, max: number, windowMs: number) {
  const now = Date.now()
  const v = await change<{ until: number; n: number }>('rate:' + key, (r) =>
    !r || r.until <= now ? { until: now + windowMs, n: 1 } : { ...r, n: r.n + 1 },
  )
  return !!v && v.n <= max
}

import { status } from './model'
import { list } from './db'
export async function publicStores() {
  return (await list<Shop>('shop:'))
    .map((r) => r.value)
    .filter((s) => status(s) === 'live')
    .map(({ slug, profile: { name, address, district } }) => ({ slug, name, address, district }))
}
