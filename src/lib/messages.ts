import { createTransport } from 'nodemailer'
import { local, change, list, write } from './db'
import { getShop } from './shops'
import type { Lang, Shop, Account } from './model'

type Kind = 'stock' | 'renewal'
type Channel = 'whatsapp' | 'email'
export type Delivery = {
  shopId: string
  kind: Kind
  channel: Channel
  attempts: number
  next: number
  state: 'working' | 'accepted' | 'simulated' | 'cancelled' | 'failed'
}
const day = 86400000

async function whatsapp(mobile: string, lang: Lang, kind: Kind | 'otp', code?: string) {
  const env = process.env
  const { WHATSAPP_PHONE_ID: id, WHATSAPP_TOKEN: token, WHATSAPP_VERSION: version } = env
  const template = env['WHATSAPP_' + kind.toUpperCase() + '_TEMPLATE']
  if (
    local ||
    !token ||
    !template ||
    !id ||
    !/^\d+$/.test(id) ||
    !version ||
    !/^v\d+\.\d+$/.test(version)
  )
    throw Error('WhatsApp disabled')
  const parameters = [{ type: 'text', text: code }]
  const components = code
    ? [
        { type: 'body', parameters },
        { type: 'button', sub_type: 'url', index: '0', parameters },
      ]
    : []
  const reply = await fetch('https://graph.facebook.com/' + version + '/' + id + '/messages', {
    method: 'POST',
    headers: { Authorization: 'Bearer ' + token, 'Content-Type': 'application/json' },
    body: JSON.stringify({
      messaging_product: 'whatsapp',
      to: '91' + mobile,
      type: 'template',
      template: { name: template, language: { code: lang === 'hi' ? 'hi' : 'en_US' }, components },
    }),
    signal: AbortSignal.timeout(8000),
    cache: 'no-store',
    redirect: 'error',
  })
  if (!reply.ok || !(await reply.json())?.messages?.[0]?.id) throw Error('WhatsApp rejected')
}
export async function sendCode(mobile: string, lang: Lang, code: string) {
  if (local) return
  await whatsapp(mobile, lang, 'otp', code)
}
export function due(shop: Shop, kind: Kind, now: number) {
  if (
    shop.tier === 'Basic' ||
    !shop.reminders ||
    shop.held ||
    shop.disabled ||
    shop.closed ||
    shop.until <= now
  )
    return false
  return kind === 'stock'
    ? shop.checked > 0 && now - shop.checked >= 7 * day
    : shop.until - now <= 7 * day
}
async function email(recipient: string, lang: Lang, kind: Kind) {
  const {
    SMTP_HOST: host,
    SMTP_PORT,
    SMTP_USER: user,
    SMTP_PASSWORD: pass,
    SMTP_FROM: from,
  } = process.env
  const port = Number(SMTP_PORT)
  if (
    local ||
    !host ||
    !user ||
    !pass ||
    !from ||
    !Number.isInteger(port) ||
    port <= 0 ||
    port > 65535
  )
    throw Error('SMTP disabled')
  const transport = createTransport({
    host,
    port,
    secure: port === 465,
    requireTLS: true,
    auth: { user, pass },
    connectionTimeout: 8000,
    socketTimeout: 10000,
    greetingTimeout: 8000,
    disableFileAccess: true,
    disableUrlAccess: true,
  })
  const hi = lang === 'hi'
  const subject =
    kind === 'stock'
      ? hi
        ? 'Pharmly पर अपना स्टॉक जाँचें'
        : 'Review stock on Pharmly'
      : hi
        ? 'Pharmly प्लान का नवीनीकरण'
        : 'Pharmly renewal reminder'
  const text =
    kind === 'stock'
      ? hi
        ? 'पूरी सूची जाँचे हुए सात दिन हो गए हैं। साइन इन करके स्टॉक अपडेट करें।'
        : 'It has been at least seven days since your last full stock check. Sign in to confirm or update your list.'
      : hi
        ? 'आपका प्लान सात दिन के अंदर समाप्त होगा। जारी रखने के लिए साइन इन करके प्लान चुनें।'
        : 'Your plan expires within seven days. Sign in and choose a plan to continue.'
  const settings = hi ? 'रिमाइंडर बंद करने के लिए सेटिंग्स खोलें।' : 'Turn off reminders in Settings.'
  const result = await transport.sendMail({
    from,
    to: { name: '', address: recipient },
    subject,
    text: text + '\n\n' + settings,
  })
  if (!result.accepted.length) throw Error('Email rejected')
}

export async function deliver(
  shop: Shop,
  owner: Account,
  kind: Kind,
  channel: Channel,
  now = Date.now(),
) {
  if (owner.role !== 'owner' || owner.shopId !== shop.id || !due(shop, kind, now)) return null
  const stamp = kind === 'stock' ? shop.checked : shop.until
  const cycle = kind === 'stock' ? Math.floor((now - stamp) / (7 * day)) : 0
  const key = ['delivery', shop.id, kind, channel, stamp, cycle].join(':')
  let claim = false
  const record = await change<Delivery>(key, (v) => {
    if (
      v &&
      (v.attempts >= 3 || v.next > now || ['simulated', 'accepted', 'cancelled'].includes(v.state))
    )
      return v
    claim = true
    return {
      shopId: shop.id,
      kind,
      channel,
      attempts: (v?.attempts || 0) + 1,
      next: now + 600000,
      state: 'working',
    }
  })
  if (!claim || !record) return null
  try {
    const current = await getShop(shop.id)
    if (!due(current, kind, now) || (kind === 'stock' ? current.checked : current.until) !== stamp)
      record.state = 'cancelled'
    else if (local) record.state = 'simulated'
    else {
      if (channel === 'email') await email(owner.email, current.lang, kind)
      else await whatsapp(owner.mobile, current.lang, kind)
      record.state = 'accepted'
    }
  } catch {
    record.state = 'failed'
    record.next = now + 3600000 * 2 ** record.attempts
  }
  await write(key, record)
  return record.state
}

export async function sendReminders(
  findOwner: (id: string) => Promise<Account | null>,
  now = Date.now(),
) {
  const summary = { accepted: 0, failed: 0, simulated: 0, cancelled: 0 }
  for (const { value: shop } of await list<Shop>('shop:')) {
    if (!shop.reminders || shop.disabled || shop.closed) continue
    const owner = await findOwner(shop.id)
    if (!owner) continue
    const channels: Channel[] = ['whatsapp']
    if (owner.email && (local || process.env.SMTP_HOST)) channels.push('email')
    for (const kind of ['stock', 'renewal'] as const) {
      for (const channel of channels) {
        const result = await deliver(shop, owner, kind, channel, now)
        if (result) summary[result]++
      }
    }
  }
  return summary
}

export function hospitalChoice(text: string) {
  const value = text.trim().toLowerCase()
  if (['hospital', 'अस्पताल', 'हॉस्पिटल'].includes(value)) return true
  if (['retail', 'रिटेल', 'खुदरा'].includes(value)) return false
  return null
}
