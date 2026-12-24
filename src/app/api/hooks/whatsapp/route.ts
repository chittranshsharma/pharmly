import { timingSafeEqual } from 'node:crypto'
import { accountByMobile } from '@/lib/auth'
import { verifyHook } from '@/lib/billing-core'
import { change, write } from '@/lib/db'
import { getShop, local } from '@/lib/shops'
import { hospitalChoice } from '@/lib/messages'

export async function GET(req: Request) {
  const qs = new URL(req.url).searchParams
  const expected = Buffer.from(process.env.WHATSAPP_VERIFY_TOKEN || '')
  const supplied = Buffer.from(qs.get('hub.verify_token') || '')
  const challenge = qs.get('hub.challenge')
  if (
    local ||
    !expected.length ||
    !challenge ||
    qs.get('hub.mode') !== 'subscribe' ||
    supplied.length !== expected.length ||
    !timingSafeEqual(supplied, expected)
  ) {
    return new Response(null, { status: 403 })
  }
  return new Response(challenge, {
    headers: { 'Content-Type': 'text/plain', 'Cache-Control': 'no-store' },
  })
}

export async function POST(req: Request) {
  const signature = req.headers.get('x-hub-signature-256')
  const secret = process.env.WHATSAPP_APP_SECRET
  const phoneId = process.env.WHATSAPP_PHONE_ID
  if (local || !secret || !phoneId || !signature?.startsWith('sha256='))
    return new Response(null, { status: 403 })
  if (Number(req.headers.get('content-length')) > 131072) return new Response(null, { status: 413 })
  const bytes = Buffer.from(await req.arrayBuffer())
  if (bytes.length > 131072 || !verifyHook(bytes, signature.slice(7), secret))
    return new Response(null, { status: 403 })
  try {
    const data = JSON.parse(bytes.toString('utf8'))
    if (data.object !== 'whatsapp_business_account') return new Response(null, { status: 400 })
    for (const entry of data.entry || []) {
      for (const changeEvent of entry.changes || []) {
        const event = changeEvent.value
        if (changeEvent.field !== 'messages' || event?.metadata?.phone_number_id !== phoneId) continue
        for (const message of event.messages || []) {
          if (
            message.type !== 'text' ||
            typeof message.text?.body !== 'string' ||
            !/^91[6-9]\d{9}$/.test(message.from)
          )
            continue
          const choice = hospitalChoice(message.text.body)
          const stamp = Number(message.timestamp) * 1000
          if (choice === null || !Number.isSafeInteger(stamp) || Math.abs(stamp - Date.now()) > 86400000)
            continue
          const owner = await accountByMobile(message.from)
          if (!owner || owner.role !== 'owner') continue
          const shop = await getShop(owner.shopId)
          if (shop.closed || shop.held) continue
          let fresh = false
          await change<number>('hospital-stamp:' + shop.id, (previous) => {
            if (previous && previous >= stamp) return previous
            fresh = true
            return stamp
          })
          if (fresh) await write('hospital:' + shop.id, choice)
        }
      }
    }
    return new Response(null, { status: 200 })
  } catch {
    return new Response(null, { status: 503 })
  }
}
