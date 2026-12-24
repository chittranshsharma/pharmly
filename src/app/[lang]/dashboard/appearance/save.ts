'use server'
import { assertOrigin } from '@/lib/auth'
import { ownerShop } from '@/lib/storeOwner'
import { appearance } from '@/lib/store'
import { updateShop } from '@/lib/shops'
import { revalidatePath } from 'next/cache'

export async function save(lang: string, _previous: string, data: FormData) {
  const shop = await ownerShop(lang)
  try {
    await assertOrigin()
    const layout = String(data.get('layout') ?? '')
    const color = String(data.get('color') ?? '')
    await updateShop(shop.id, (current) => {
      const updated = appearance(current, layout, color)
      if (!updated) throw Error('Invalid design')
      return updated
    })
  } catch {
    return 'error'
  }
  revalidatePath('/' + lang + '/dashboard/appearance')
  return 'saved'
}
