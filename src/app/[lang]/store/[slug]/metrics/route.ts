import { assertOrigin } from '@/lib/auth'
import { change } from '@/lib/db'
import { findShop, rate } from '@/lib/shops'
import { publicState, validSlug } from '@/lib/store'
import { countKey, increment, type Counts } from '@/lib/storeMetrics'

export async function POST(
  request: Request,
  { params }: { params: Promise<{ lang: string; slug: string }> },
) {
  try {
    await assertOrigin()
  } catch {
    return new Response(null, { status: 403 })
  }
  const { lang, slug } = await params
  if (!['en', 'hi'].includes(lang) || !validSlug(slug) || slug === 'sample')
    return new Response(null, { status: 404 })
  const length = Number(request.headers.get('content-length'))
  if (
    request.headers.get('content-type') !== 'application/json' ||
    length < 1 ||
    length > 128 ||
    !Number.isInteger(length)
  )
    return new Response(null, { status: 400 })
  const event: unknown = await request.json().catch(() => null)
  const shop = await findShop(slug)
  if (!shop || publicState(shop) !== 'live' || shop.tier === 'Basic')
    return new Response(null, { status: 404 })
  if (!increment(null, shop, event)) return new Response(null, { status: 400 })
  if (!(await rate('store-metrics:' + shop.id, 180, 60000))) return new Response(null, { status: 429 })
  await change<Counts>(countKey(shop.id), (old) => increment(old, shop, event) ?? old)
  return new Response(null, { status: 204 })
}
