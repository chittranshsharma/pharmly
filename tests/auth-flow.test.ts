import { afterAll, beforeAll, expect, it, vi } from 'vitest'
import { randomUUID } from 'node:crypto'
import type { Account } from '../src/lib/model'

const jar = vi.hoisted(() => new Map<string, string>())
const origin = vi.hoisted(() => ({ url: 'http://localhost:3000' }))
vi.mock('next/headers', () => ({
  headers: async () => new Headers({ host: 'localhost:3000', origin: origin.url }),
  cookies: async () => ({
    get: (k: string) => (jar.has(k) ? { value: jar.get(k) } : undefined),
    set: (k: string, v: string) => jar.set(k, v),
    delete: (k: string) => jar.delete(k),
  }),
}))
vi.mock('next/navigation', () => ({
  redirect: (to: string) => {
    throw Error('go ' + to)
  },
}))
beforeAll(() => {
  vi.stubEnv('PHARMLY_LOCAL', '1')
  vi.stubEnv('VERCEL', '')
  vi.stubEnv('DATABASE_URL', '')
  vi.stubEnv('OPS_MOBILES', '')
})
afterAll(() => vi.unstubAllEnvs())
function form(input: Record<string, string>) {
  const f = new FormData()
  for (const [key, value] of Object.entries(input)) f.set(key, value)
  return f
}
const password = 'fictional-example-456'
async function create(mobile: string, staff = false) {
  const auth = await import('../src/lib/auth')
  const response = await auth.authenticate(
    'register',
    'en',
    {},
    form({ mobile, name: 'Fictional shop owner', password, confirm: password, consent: 'on' }),
  )
  expect(response.localCode).toMatch(/^\d{6}$/)
  const submission = form({ code: response.localCode!, stage: 'check', mobile })
  await expect(auth.authenticate('register', 'en', response, submission)).rejects.toThrow(
    staff ? 'go /en/dashboard/stock' : 'go /en/dashboard',
  )
  expect((await auth.authenticate('register', 'en', response, submission)).error).toBeTruthy()
  return (await auth.current())!
}
it('requires same origin and consent and uses generic sign-in failures', async () => {
  const auth = await import('../src/lib/auth')
  const mobile = '9000000100'
  const input = form({ mobile, name: 'Synthetic', password, confirm: password })
  expect((await auth.authenticate('register', 'en', {}, input)).error).toContain('terms')
  origin.url = 'http://example.invalid'
  await expect(auth.assertOrigin()).rejects.toThrow()
  origin.url = 'http://localhost:3000'
  const missing = await auth.authenticate('login', 'en', {}, form({ mobile, password }))
  await create(mobile)
  const wrong = await auth.authenticate('login', 'en', {}, form({ mobile, password: 'bad' }))
  expect(wrong).toEqual(missing)
})
it('starts Standard after verification, limits invitations and clears removed or revoked access', async () => {
  const auth = await import('../src/lib/auth')
  const { updateShop, getShop } = await import('../src/lib/shops')
  const owner = await create('9000000101')
  const s = await getShop(owner.shopId)
  expect(s.trial).toBe(true)
  expect(s.tier).toBe('Standard')
  expect(s.until - Date.now()).toBeGreaterThan(7 * 86400000 - 5000)
  expect(await auth.inviteStaff(owner, '9000000102')).toBe(false)
  await updateShop(s.id, (shop) => ({ ...shop, tier: 'Premium' }))
  for (let i = 2; i <= 6; i++) expect(await auth.inviteStaff(owner, '900000010' + i)).toBe(true)
  expect(await auth.inviteStaff(owner, '9000000107')).toBe(false)
  const employee = await create('9000000102', true)
  expect(employee.role).toBe('staff')
  expect(employee.shopId).toBe(owner.shopId)
  expect(await auth.inviteStaff(employee, '9000000107')).toBe(false)
  await updateShop(s.id, (shop) => ({ ...shop, until: 0 }))
  expect(await auth.current()).toBeNull()
  await updateShop(s.id, (shop) => ({ ...shop, until: s.until }))
  await auth.removeStaff(owner, employee.mobile)
  expect(await auth.current()).toBeNull()
})
it('resets through a fresh code, revokes older sessions and supports logout', async () => {
  const auth = await import('../src/lib/auth')
  const { mobile } = await create('9000000108')
  const oldSession = jar.get('pharmly-local')!
  const response = await auth.authenticate('recover', 'en', {}, form({ mobile }))
  const next = 'different-synthetic-pass'
  const submission = form({
    mobile,
    password: next,
    confirm: next,
    code: response.localCode!,
    stage: 'check',
  })
  await expect(auth.authenticate('recover', 'en', response, submission)).rejects.toThrow(
    'go /en/dashboard',
  )
  const active = jar.get('pharmly-local')!
  jar.set('pharmly-local', oldSession)
  expect(await auth.current()).toBeNull()
  jar.set('pharmly-local', active)
  expect((await auth.current())?.mobile).toBe(mobile)
  await expect(auth.logout()).rejects.toThrow('go /en/login')
  jar.set('pharmly-local', active)
  expect(await auth.current()).toBeNull()
})
it('deduplicates payment and reminder retries, isolates orders and restricts refunds', async () => {
  const billing = await import('../src/lib/billing')
  const msg = await import('../src/lib/messages')
  const { updateShop, getShop } = await import('../src/lib/shops')
  const owner = await create('9000000109')
  const nonce = randomUUID()
  const order = await billing.createOrder(owner, 'Premium', nonce)
  expect(order.state).toBe('paid')
  expect(order.amount).toBe(499900)
  expect(await billing.createOrder(owner, 'Premium', nonce)).toEqual(order)
  const other = await create('9000000110')
  expect(await billing.ordersFor(other.shopId)).toHaveLength(0)
  await expect(billing.createOrder({ ...owner, role: 'staff' }, 'Basic', randomUUID())).rejects.toThrow()
  const now = Date.now()
  const s = await updateShop(owner.shopId, (v) => ({
    ...v,
    reminders: true,
    checked: now - 7 * 86400000,
  }))
  expect(msg.due({ ...s, tier: 'Basic' }, 'stock', now)).toBe(false)
  expect(msg.due({ ...s, tier: 'Basic', until: now + 1000 }, 'renewal', now)).toBe(false)
  expect(await msg.deliver(s, other, 'stock', 'whatsapp', now)).toBeNull()
  expect(await msg.deliver(s, owner, 'stock', 'whatsapp', now - 1)).toBeNull()
  expect(await msg.deliver(s, owner, 'stock', 'whatsapp', now)).toBe('simulated')
  expect(await msg.deliver(s, owner, 'stock', 'whatsapp', now)).toBeNull()
  expect(await msg.deliver(s, owner, 'stock', 'whatsapp', now + 7 * 86400000)).toBe('simulated')
  await updateShop(s.id, (v) => ({ ...v, reminders: false }))
  expect(await msg.deliver(s, owner, 'stock', 'email', now)).toBe('cancelled')
  expect(await billing.requestRefund(owner, order.id)).toBe(false)
  const ops: Account = { ...other, role: 'ops' }
  expect(await billing.requestRefund(ops, order.id)).toBe(true)
  expect(await billing.requestRefund(ops, order.id)).toBe(false)
  expect((await getShop(s.id)).until).toBe(0)
  expect((await billing.ordersFor(s.id))[0].state).toBe('refunded')
})
it('does not reuse a staff invite when the user becomes an operator', async () => {
  const auth = await import('../src/lib/auth')
  const { updateShop, getShop } = await import('../src/lib/shops')
  const owner = await create('9000000511')
  const shop = await updateShop(owner.shopId, (s) => ({ ...s, tier: 'Premium' }))
  const mobile = '9000000512'
  expect(await auth.inviteStaff(owner, mobile)).toBe(true)
  vi.stubEnv('OPS_MOBILES', mobile)
  const code = await auth.authenticate(
    'register',
    'en',
    {},
    form({ mobile, name: 'Operator', password, confirm: password, consent: 'on' }),
  )
  await expect(
    auth.authenticate('register', 'en', code, form({ mobile, code: code.localCode!, stage: 'check' })),
  ).rejects.toThrow('go /en/ops')
  expect(await getShop(owner.shopId)).toEqual(shop)
  vi.stubEnv('OPS_MOBILES', '')
})
