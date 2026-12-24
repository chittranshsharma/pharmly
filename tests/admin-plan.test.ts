import { it, expect } from 'vitest'
import { editShop, revision } from '@/lib/admin-plan'
import { newShop, status, type Account } from '@/lib/model'
const actor: Account = { id: 'op', role: 'ops', shopId: 'ops', name: 'Test', mobile: '', email: '' }
const user: Account = { ...actor, id: 'test', shopId: 's', role: 'owner' }
const s = { ...newShop('s'), until: 1000, approved: true, published: true, slug: 'example' }
const input = { action: 'extend', days: '7', tier: 'Premium', version: revision(s) }
it('extends active and expired trials only once', () => {
  const x = editShop(s, actor, user, input, 0, 1)
  expect(x.until).toBe(1000 + 7 * 86400000)
  expect(editShop(s, actor, user, input, 0, 2000).until).toBe(2000 + 7 * 86400000)
  expect(() => editShop(x, actor, user, input, 0, 1)).toThrow()
  for (const days of ['0', '-1', '1.5', '366'])
    expect(() => editShop(s, actor, user, { ...input, days }, 0, 1)).toThrow()
})
it('guards actors, targets and limits', () => {
  for (const target of [actor, { ...user, shopId: 'other' }])
    expect(() => editShop(s, actor, target, input, 0, 1)).toThrow()
  expect(() => editShop(s, user, user, input, 0, 1)).toThrow()
  expect(() =>
    editShop(s, actor, user, { ...input, action: 'plan', tier: 'Basic' }, 1, 1),
  ).toThrow()
})
it('switches tier without charging and grants a separate annual term', () => {
  expect(editShop(s, actor, user, { ...input, action: 'plan' }, 0, 1)).toMatchObject({
    tier: 'Premium',
    until: 1000,
    trial: true,
  })
  const grant = editShop(s, actor, user, { ...input, action: 'grant' }, 0, 1)
  expect(grant).toMatchObject({ until: 1 + 365 * 86400000, trial: false })
  expect(() => editShop(grant, actor, user, { ...input, version: revision(grant) }, 0, 1)).toThrow()
})
it('disables the shop and invalidates sessions without clearing other holds', () => {
  const off = editShop(s, actor, user, { ...input, action: 'disable' }, 0, 1)
  expect(status(off, 1)).toBe('held')
  const on = editShop(
    { ...off, held: true },
    actor,
    user,
    { ...input, action: 'enable', version: revision(off) },
    0,
    1,
  )
  expect(on).toMatchObject({ held: true, disabled: false, accessVersion: 2 })
  const staff = editShop(
    s,
    actor,
    { ...user, role: 'staff' },
    { ...input, action: 'disable' },
    0,
    1,
  )
  expect(staff.staffAccess?.test.disabled).toBe(true)
  expect(status(staff, 1)).toBe('live')
})
