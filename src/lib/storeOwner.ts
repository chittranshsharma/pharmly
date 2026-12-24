import { redirect, notFound } from 'next/navigation'
import { requireAccount } from './auth'
import { getShop } from './shops'

export async function ownerShop(lang: string) {
  if (lang !== 'en' && lang !== 'hi') notFound()
  const a = await requireAccount(lang)
  if (a.role !== 'owner') redirect('/' + lang + (a.role === 'ops' ? '/ops' : '/dashboard/stock'))
  return getShop(a.shopId)
}
