import { createHash, randomBytes, randomInt, randomUUID } from 'node:crypto'
import { cookies, headers } from 'next/headers'
import { redirect } from 'next/navigation'
import bcrypt from 'bcryptjs'
import { read, write, list, remove, change } from './db'
import { getShop, local } from './shops'
import { newShop, type Account, type Lang } from './model'
import { normalize, challenge, attempt, liveSession, type Purpose } from './auth-core'
import { sendCode } from './messages'

type Member = {
  profile: Account
  hash: string
  generation: string
  consent: { at: number; version: string; lang: Lang }
}
type Session = {
  access?: string
  mobile: string
  generation: string
  until: number
  shopId: string
}
type Draft = { name: string; email: string; hash: string; lang: Lang }
type Pending = ReturnType<typeof challenge> & { draft?: Draft }
type Seat = { mobile: string; accepted: boolean }
const cookie = () => (local ? 'pharmly-local' : '__Host-pharmly')
const digest = (v: string) => createHash('sha256').update(v).digest('hex')
const userKey = (mobile: string) => 'member:' + digest(mobile)
const operator = (mobile: string) =>
  !!process.env.OPS_MOBILES?.split(',')
    .map((n) => n.trim())
    .includes(mobile)
function secret() {
  const key = process.env.AUTH_SECRET
  if (key && key.length >= 32) return key
  if (local) return 'local-only-synthetic-challenge-key'
  throw Error('Authentication disabled')
}
export async function assertOrigin() {
  const h = await headers()
  const origin = h.get('origin')
  if (!origin) throw Error('Missing origin')
  const url = new URL(origin)
  if (
    local &&
    ['localhost', '127.0.0.1', '[::1]'].includes(url.hostname) &&
    url.host === h.get('host')
  )
    return
  if (
    !local &&
    url.protocol === 'https:' &&
    process.env.SITE_URL &&
    url.origin === new URL(process.env.SITE_URL).origin
  )
    return
  throw Error('Origin rejected')
}
export async function throttle(bucket: string, limit: number, duration: number) {
  const now = Date.now()
  let ok = false
  await change<number[]>('throttle:' + digest(bucket), (old) => {
    const times = (old || []).filter((t) => now - t < duration)
    ok = times.length < limit
    return ok ? [...times, now] : times
  })
  return ok
}
async function createSession(m: Member, remember: boolean) {
  const jar = await cookies()
  const old = jar.get(cookie())?.value
  if (old) await remove('session:' + digest(old))
  const token = randomBytes(32).toString('hex')
  const shop = m.profile.role === 'ops' ? null : await getShop(m.profile.shopId)
  const access = shop ? accessKey(shop, m.profile.id) : undefined
  const age = remember ? 30 * 86400 : 12 * 3600
  await write('session:' + digest(token), {
    mobile: m.profile.mobile,
    generation: m.generation,
    access,
    until: Date.now() + age * 1000,
    shopId: m.profile.shopId,
  })
  jar.set(cookie(), token, {
    httpOnly: true,
    secure: !local,
    path: '/',
    sameSite: 'lax',
    ...(remember ? { maxAge: age } : {}),
  })
}
function accessKey(shop: Awaited<ReturnType<typeof getShop>>, id: string) {
  return (shop.accessVersion || 0) + '/' + (shop.staffAccess?.[id]?.version || 0)
}
async function authorized(account: Account, session?: Session) {
  if (account.role === 'ops') return operator(account.mobile)
  const shop = await getShop(account.shopId)
  if (shop.closed || shop.disabled || shop.staffAccess?.[account.id]?.disabled) return false
  if (session && (session.access || '0/0') !== accessKey(shop, account.id)) return false
  if (account.role === 'owner') return true
  return (
    shop.tier === 'Premium' &&
    shop.until > Date.now() &&
    !!(await roster(shop.id)).some((s) => s.mobile === account.mobile && s.accepted)
  )
}
export async function current(): Promise<Account | null> {
  const token = (await cookies()).get(cookie())?.value
  if (!token || !/^\w{64}$/.test(token)) return null
  const session = await read<Session>('session:' + digest(token))
  if (!session) return null
  const member = await read<Member>(userKey(session.mobile))
  if (
    !member ||
    !liveSession(session, member.generation) ||
    session.shopId !== member.profile.shopId ||
    !(await authorized(member.profile, session))
  )
    return null
  return member.profile
}
export async function requireAccount(lang: string) {
  const a = await current()
  if (!a) redirect('/' + (lang === 'hi' ? 'hi' : 'en') + '/login')
  return a
}
export async function logout() {
  'use server'
  await assertOrigin()
  const jar = await cookies()
  const token = jar.get(cookie())?.value
  if (token) await remove('session:' + digest(token))
  jar.delete(cookie())
  const ref = (await headers()).get('referer')
  redirect(ref && new URL(ref).pathname.startsWith('/hi/') ? '/hi/login' : '/en/login')
}
export async function revokeShop(shopId: string) {
  for (const { key, value } of await list<Session>('session:'))
    if (value.shopId === shopId) await remove(key)
}
export async function ownerFor(shopId: string) {
  const mobile = await read<string>('owner:' + shopId)
  if (!mobile) return null
  const member = await read<Member>(userKey(mobile))
  return member?.profile.role === 'owner' && member.profile.shopId === shopId
    ? member.profile
    : null
}
const roster = async (shopId: string) => (await read<Seat[]>('team:' + shopId)) || []
export async function staff(owner: Account) {
  if (owner.role !== 'owner') throw Error('Owner only')
  return roster(owner.shopId)
}
export async function inviteStaff(owner: Account, input: string) {
  const mobile = normalize(input)
  if (!mobile || owner.role !== 'owner' || operator(mobile) || mobile === owner.mobile) return false
  const shop = await getShop(owner.shopId)
  if (
    shop.closed ||
    shop.tier !== 'Premium' ||
    shop.until <= Date.now() ||
    (await read(userKey(mobile)))
  )
    return false
  const key = 'invite:' + digest(mobile)
  if ((await change<string>(key, (v) => v || shop.id)) !== shop.id) return false
  const seats = await change<Seat[]>('team:' + shop.id, (v) => {
    const all = v || []
    if (all.length >= 5 || all.some((s) => s.mobile === mobile)) return all
    return [...all, { mobile, accepted: false }]
  })
  if (seats?.some((s) => s.mobile === mobile)) return true
  await change<string>(key, (v) => (v === shop.id ? null : v))
  return false
}
export async function removeStaff(owner: Account, input: string) {
  const mobile = normalize(input)
  if (!mobile || owner.role !== 'owner') throw Error('Owner only')
  await change<Seat[]>('team:' + owner.shopId, (v) => (v || []).filter((s) => s.mobile !== mobile))
  await change<string>('invite:' + digest(mobile), (v) => (v === owner.shopId ? null : v))
  await change<Member>(userKey(mobile), (v) =>
    v?.profile.role === 'staff' && v.profile.shopId === owner.shopId ? null : v,
  )
}
async function enroll(mobile: string, draft: Draft) {
  const invitation = operator(mobile) ? null : await read<string>('invite:' + digest(mobile))
  const role = operator(mobile) ? 'ops' : invitation ? 'staff' : 'owner'
  const shopId = invitation || randomUUID()
  if (invitation) {
    const shop = await getShop(shopId)
    if (shop.closed || shop.tier !== 'Premium' || shop.until <= Date.now()) return null
    const seats = await change<Seat[]>('team:' + shopId, (v) =>
      (v || []).map((s) => (s.mobile === mobile ? { mobile, accepted: true } : s)),
    )
    if (!seats?.some((s) => s.mobile === mobile)) return null
  }
  const member: Member = {
    profile: { id: randomUUID(), mobile, shopId, name: draft.name, email: draft.email, role },
    hash: draft.hash,
    generation: randomUUID(),
    consent: { version: process.env.TERMS_VERSION || '1', at: Date.now(), lang: draft.lang },
  }
  const saved = await change<Member>(userKey(mobile), (v) => v || member)
  if (saved?.generation !== member.generation) return null
  if (role === 'owner') {
    await change('shop:' + shopId, (old) => {
      if (old) throw Error('Shop exists')
      return { ...newShop(shopId), lang: draft.lang }
    })
    await write('owner:' + shopId, mobile)
  }
  return member
}
const dummy = '$2b$12$wXQgYQp82xeugKojO9catunP1Ee1pbLh0zCPjiNTB086zzK3B0j0.'
export type SignState = {
  error?: string
  mobile?: string
  step?: boolean
  localCode?: string
  registered?: boolean
}
export async function authenticate(
  mode: Purpose | 'login',
  lang: Lang,
  prev: SignState,
  data: FormData,
): Promise<SignState> {
  const t = (en: string, hi: string) => (lang === 'hi' ? hi : en)
  const get = (key: string) => String(data.get(key) || '')
  const mobile = normalize(get('mobile'))
  const verify = get('stage') === 'check'
  const fail = (error: string) => ({
    ...(verify ? { step: true, mobile, localCode: local ? prev.localCode : undefined } : {}),
    error,
  })
  const generic = t(
    'We could not verify these details. Please try again or contact support.',
    'विवरण की पुष्टि नहीं हुई। दोबारा कोशिश करें या सहायता लें।',
  )
  let signed: Member | null = null
  try {
    await assertOrigin()
    if (!mobile)
      return fail(t('Enter a 10-digit Indian mobile number.', '10 अंकों का भारतीय मोबाइल नंबर लिखें।'))
    const h = await headers()
    const ip =
      h.get('x-real-ip') || h.get('x-forwarded-for')?.split(',').at(-1)?.trim() || 'unknown'
    const limited = t(
      'Too many attempts. Wait a few minutes before trying again.',
      'बहुत ज़्यादा प्रयास हुए। कुछ मिनट बाद फिर कोशिश करें।',
    )
    if (
      !(await throttle('source:' + ip, 60, 600000)) ||
      !(await throttle('access:' + mobile, 15, 600000))
    )
      return fail(limited)
    const password = get('password')
    const key = 'code:' + mode + ':' + digest(mobile)
    if (mode === 'login') {
      const member = await read<Member>(userKey(mobile))
      const match = await bcrypt.compare(password.slice(0, 72), member?.hash || dummy)
      if (
        !match ||
        !member ||
        Buffer.byteLength(password) > 72 ||
        !(await authorized(member.profile))
      )
        return fail(
          t(
            'Check your mobile number and password or recover access.',
            'मोबाइल और पासवर्ड जाँचें या पासवर्ड रीसेट करें।',
          ),
        )
      signed = member
    } else {
      let draft: Draft | undefined
      if ((mode === 'register' && !verify) || (mode === 'recover' && verify)) {
        if (password.length < 8 || Buffer.byteLength(password) > 72 || password !== get('confirm'))
          return fail(
            t(
              'Use at least 8 characters, up to 72 bytes. Both passwords must match.',
              'कम से कम 8 अक्षर और अधिकतम 72 बाइट रखें। दोनों पासवर्ड एक जैसे हों।',
            ),
          )
      }
      if (mode === 'register' && !verify) {
        const name = get('name').trim(),
          email = get('email').trim()
        if (
          !name ||
          name.length > 100 ||
          email.length > 254 ||
          (email && !/^[^@\s,;<>]+@[^@\s,;<>]+\.[^@\s,;<>]+$/.test(email)) ||
          get('consent') !== 'on'
        )
          return fail(
            t(
              'Enter your name, check your email and accept the terms.',
              'नाम लिखें, ईमेल जाँचें और शर्तें स्वीकार करें।',
            ),
          )
        draft = { name, email, hash: await bcrypt.hash(password, 12), lang }
      }
      if (!verify) {
        if (
          !(await throttle('send:' + mobile, 3, 600000)) ||
          !(await throttle('resend:' + mode + ':' + mobile, 1, 30000))
        )
          return fail(limited)
        const code = String(randomInt(1000000)).padStart(6, '0')
        const task = { ...challenge(mode, mobile, code, secret()), draft }
        await write(key, task)
        try {
          await sendCode(mobile, lang, code)
        } catch {
          await change<Pending>(key, (v) => (v?.id === task.id ? null : v))
          return fail(
            t(
              'WhatsApp verification is unavailable. Try again later or contact support.',
              'WhatsApp पुष्टि उपलब्ध नहीं है। कुछ देर बाद कोशिश करें या सहायता लें।',
            ),
          )
        }
        return { step: true, mobile, localCode: local ? code : undefined }
      }
      const verified: Pending[] = []
      await change<Pending>(key, (task) => {
        const result = attempt(task, mode, get('code'), secret())
        if (result.ok && task) verified.push(task)
        return result.next && task ? { ...task, ...result.next } : null
      })
      const task = verified[0]
      if (!task)
        return fail(
          t(
            'That code is incorrect or expired. Check the latest code or request another.',
            'कोड गलत है या समय बीत गया। नवीनतम कोड जाँचें या नया मँगाएँ।',
          ),
        )
      if (mode === 'register' && task.draft) signed = await enroll(mobile, task.draft)
      else if (mode === 'recover') {
        const hash = await bcrypt.hash(password, 12)
        signed = await change<Member>(userKey(mobile), (v) =>
          v ? { ...v, hash, generation: randomUUID() } : null,
        )
      }
    }
    if (!signed || !(await authorized(signed.profile))) return { error: generic }
    await createSession(signed, get('remember') === 'on')
  } catch {
    return { error: generic }
  }
  const target =
    signed.profile.role === 'ops'
      ? 'ops'
      : signed.profile.role === 'staff'
        ? 'dashboard/stock'
        : 'dashboard'
  redirect('/' + lang + '/' + target)
}
export async function accountByMobile(input: string): Promise<Account | null> {
  const mobile = normalize(input)
  if (!mobile) return null
  return (await read<Member>(userKey(mobile)))?.profile || null
}

export async function purgeAccounts(shopId: string) {
  if (!(await getShop(shopId)).closed) throw Error('Closure required')
  await revokeShop(shopId)
  const phones = new Set<string>()
  for (const { key, value } of await list<Member>('member:')) {
    if (value.profile.shopId !== shopId) continue
    phones.add(value.profile.mobile)
    await change<Member>(key, (v) => (v?.profile.shopId === shopId ? null : v))
  }
  for (const seat of await roster(shopId)) {
    phones.add(seat.mobile)
    await change<string>('invite:' + digest(seat.mobile), (v) => (v === shopId ? null : v))
  }
  for (const mobile of phones) {
    for (const mode of ['register', 'recover']) await remove('code:' + mode + ':' + digest(mobile))
  }
  await remove('team:' + shopId)
  await remove('owner:' + shopId)
}
