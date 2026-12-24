import { cleanClosures } from '@/lib/cases'
import { timingSafeEqual } from 'node:crypto'
import { ownerFor } from '@/lib/auth'
import { reviewPending } from '@/lib/billing'
import { sendReminders } from '@/lib/messages'
import { change, list } from '@/lib/db'

export const dynamic = 'force-dynamic'

async function run(req: Request) {
  const secret = process.env.CRON_SECRET
  const expected = Buffer.from('Bearer ' + secret)
  const received = Buffer.from(req.headers.get('authorization') || '')
  if (
    !secret ||
    secret.length < 16 ||
    expected.length !== received.length ||
    !timingSafeEqual(expected, received)
  ) {
    return new Response(null, { status: 401 })
  }
  const now = Date.now()
  for (const prefix of ['session:', 'code:', 'upload:', 'rate:']) {
    for (const { key, value } of await list<{ until: number }>(prefix)) {
      if (value.until <= now)
        await change<{ until: number }>(key, (old) => (old && old.until > now ? old : null))
    }
  }
  for (const { key, value } of await list<number[]>('throttle:')) {
    if (!value.some((n) => n > now - 86400000))
      await change<number[]>(key, (old) => (old?.some((n) => n > now - 86400000) ? old : null))
  }
  await cleanClosures(now)
  await reviewPending(now)
  return Response.json(await sendReminders(ownerFor, now), { headers: { 'Cache-Control': 'no-store' } })
}
export { run as POST, run as GET }
