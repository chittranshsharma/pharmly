'use server'
import { assertOrigin, requireAccount, accountByMobile } from '@/lib/auth'
import { read } from '@/lib/db'
import { updateShop } from '@/lib/shops'
import { editShop } from '@/lib/admin-plan'
import { revalidatePath } from 'next/cache'

export async function manage(lang: string, previous: string, data: FormData) {
  await assertOrigin()
  const actor = await requireAccount(lang)
  if (actor.role !== 'ops' || !['en', 'hi'].includes(lang)) throw Error('Forbidden')
  const field = (key: string) => String(data.get(key) || '')
  const target = await accountByMobile(field('mobile'))
  if (!target || target.id !== field('id') || target.role === 'ops' || field('confirm') !== 'on')
    return 'stale'
  const seats = await read<unknown[]>('team:' + target.shopId)
  try {
    await updateShop(target.shopId, (s) =>
      editShop(
        s,
        actor,
        target,
        {
          action: field('action'),
          version: field('version'),
          tier: field('tier'),
          days: field('days'),
        },
        seats?.length || 0,
        Date.now(),
      ),
    )
  } catch (e) {
    return e instanceof Error && e.message === 'limits' ? 'limits' : 'stale'
  }
  revalidatePath('/[lang]/ops/users', 'page')
  return 'saved'
}
