import { findShop } from '@/lib/shops'
import { publicItem, publicState, validSlug } from '@/lib/store'

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ lang: string; slug: string }> },
) {
  const { lang, slug } = await params
  const shop = ['en', 'hi'].includes(lang) && validSlug(slug) ? await findShop(slug) : null
  const headers = {
    'Cache-Control': 'private, no-store',
    'X-Robots-Tag': 'noindex',
  }
  if (!shop || publicState(shop) !== 'live') return new Response(null, { status: 404, headers })
  const body = {
    version: shop.version,
    hospital: shop.profile.hospital,
    rows: shop.items.map((row) => publicItem(row, shop.profile.hospital)),
  }
  return new Response(new Blob([JSON.stringify(body)]).stream(), {
    headers: { ...headers, 'Content-Type': 'application/json' },
  })
}
