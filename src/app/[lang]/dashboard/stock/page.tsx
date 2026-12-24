import { redirect } from 'next/navigation'
import { requireAccount } from '@/lib/auth'
import { getShop } from '@/lib/shops'
import { inventory } from '@/lib/stock-server'
import Stock from './Stock'

export default async function Page({ params }: { params: Promise<{ lang: string }> }) {
  const lang = (await params).lang === 'hi' ? 'hi' : 'en'
  const account = await requireAccount(lang)
  if (account.role === 'ops') redirect('/' + lang + '/ops')
  const shop = await getShop(account.shopId)
  return <Stock lang={lang} initial={inventory(shop, account.id)} />
}
