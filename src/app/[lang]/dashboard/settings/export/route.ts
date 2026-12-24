import { current } from '@/lib/auth'
import { getShop } from '@/lib/shops'
export async function GET() {
  const account = await current()
  if (account?.role !== 'owner') return new Response(null, { status: 403 })
  const { profile, slug, items, history, until, tier, reminders, checked } = await getShop(
    account.shopId,
  )
  return Response.json(
    { account, profile, slug, items, history, until, tier, reminders, checked },
    {
      headers: {
        'Cache-Control': 'private,no-store',
        'Content-Disposition': 'attachment; filename="pharmly-account.json"',
      },
    },
  )
}
