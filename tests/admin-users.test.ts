import { expect, it, vi } from 'vitest'
import Users from '@/app/[lang]/ops/users/page'
import { requireAccount } from '@/lib/auth'
import { list } from '@/lib/db'
import { demo } from '@/lib/demo'
import type { Account } from '@/lib/model'
import { renderToStaticMarkup } from 'react-dom/server'
vi.mock('@/lib/auth', () => ({ requireAccount: vi.fn() }))
vi.mock('@/lib/db', () => ({ list: vi.fn() }))
vi.mock('@/components/Brand', () => ({ Language: () => null }))
const user: Account = {
  id: 'a',
  role: 'owner',
  mobile: '7000000000',
  name: 'Example owner',
  email: '',
  shopId: demo.id,
}
const params = Promise.resolve({ lang: 'en' })
it('denies owners before reading any directory records', async () => {
  vi.mocked(requireAccount).mockResolvedValue(user)
  await expect(Users({ params })).rejects.toThrow()
  expect(list).not.toHaveBeenCalled()
})
it('includes unfinished registrations and links shops, without credential fields', async () => {
  vi.mocked(requireAccount).mockResolvedValue({ ...user, role: 'ops' })
  vi.mocked(list)
    .mockResolvedValueOnce(
      [user, { ...user, id: 'b', shopId: 'missing', name: 'New owner' }].map((profile) => ({
        key: profile.id,
        value: { profile, consent: { at: 111 }, hash: 'private-test-hash' },
      })),
    )
    .mockResolvedValueOnce([{ key: 'shop', value: { ...demo, trial: true, until: 1 } }])
  const page = await Users({ params })
  expect(JSON.stringify(page.props.children.props.children[2].props.rows)).not.toContain('private-test-hash')
  const html = renderToStaticMarkup(page)
  for (const label of [
    'New owner',
    'Example owner',
    'Sample Pharmacy',
    'Trial expired',
    'No linked pharmacy',
  ])
    expect(html).toContain(label)
})
