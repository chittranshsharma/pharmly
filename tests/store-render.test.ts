import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, it, expect, vi } from 'vitest'
import { demo } from '@/lib/demo'
import type { Shop } from '@/lib/model'
import Storefront from '@/components/shop/Storefront'
import { posterCode, Poster } from '@/app/[lang]/dashboard/qr/Poster'
import { GET } from '@/app/[lang]/store/[slug]/catalogue/route'
import { storeMetadata, renderStore } from '@/components/shop/StorePage'
import { findShop } from '@/lib/shops'

vi.mock('@/lib/shops', () => ({ findShop: vi.fn(), local: true }))
const shop: Shop = {
  ...demo,
  id: 'internal-tenant',
  slug: 'one-test',
  tier: 'Premium',
  low: 7563544,
  profile: {
    ...demo.profile,
    name: 'Fictional shop A',
    phone: '6000000000',
    whatsapp: '6000000000',
  },
  items: [
    {
      name: 'Test 1',
      pack: '5 g',
      maker: 'Fictional',
      qty: 654321,
      ptr: 987654,
      ptc: 123456,
    },
  ],
}
function req(slug: string) {
  return {
    params: Promise.resolve({ lang: 'hi', slug }),
    searchParams: Promise.resolve({}),
  }
}
function html(s: Shop, hi = false, preview = false) {
  return renderToStaticMarkup(createElement(Storefront, { shop: s, hi, preview, view: 'home' }))
}
describe('Public and private store surfaces', () => {
  it('never links demo or preview visitors to a call or a real destination', () => {
    for (const output of [html(demo), html(shop, false, true), html(shop, true, true)]) {
      expect(output).not.toMatch(/tel:|wa\.me|google\.com|internal-tenant|654321|987654|123456|7563544/)
      expect(output).toContain('type="search"')
    }
    expect(html(shop)).toContain('tel:+916000000000')
    expect(html(shop)).not.toContain('Pharmly')
    expect(html({ ...shop, tier: 'Basic' })).toContain('Pharmly')
  })
  it('keeps every layout bilingual and ignores styles above the plan', () => {
    for (let i = 0; i < 12; i++) {
      const output = html({ ...shop, profile: { ...shop.profile, layout: i } }, true)
      expect(output).toContain('data-layout="' + i + '"')
      expect(output).toContain('उपलब्धता')
      expect(output).toContain('Test 1')
    }
    expect(
      html({
        ...shop,
        tier: 'Basic',
        profile: { ...shop.profile, layout: 11 },
      }),
    ).toContain('data-layout="0"')
  })
  it('rechecks visibility and tenant when the catalogue or metadata is requested', async () => {
    const other = {
      ...shop,
      id: 'b',
      slug: 'two-test',
      items: [{ ...shop.items[0], name: 'Test 2' }],
      profile: { ...shop.profile, name: 'Fictional shop B' },
    }
    const find = vi.mocked(findShop)
    find.mockImplementation(async (slug) => (slug === shop.slug ? shop : other))
    const query = async (slug: string) => GET(new Request('https://example.org/'), req(slug))
    const first = await query(shop.slug)
    expect(first.headers.get('cache-control')).toContain('no-store')
    expect(await first.text()).not.toMatch(/Test 2|qty|ptr|ptc|prices|internal-tenant/)
    expect(await (await query(other.slug)).text()).not.toContain('Test 1')
    const metadata = await storeMetadata(req(shop.slug), 'home')
    expect(metadata.alternates?.canonical).toBe('/hi/store/one-test')
    expect(JSON.stringify(metadata)).not.toContain('Fictional shop B')
    for (const s of [
      { ...shop, held: true },
      { ...shop, published: false },
      { ...shop, closed: true },
      { ...shop, until: 1 },
      null,
    ]) {
      find.mockResolvedValue(s)
      expect((await query(shop.slug)).status).toBe(404)
      expect(JSON.stringify(await storeMetadata(req(shop.slug), 'medicines'))).not.toContain(
        'Fictional shop A',
      )
    }
    find.mockResolvedValue({ ...shop, until: 1 })
    const expired = renderToStaticMarkup(await renderStore(req(shop.slug), 'home'))
    expect(expired).toContain('Fictional shop A')
    expect(expired).not.toMatch(/Test 1|DEMO-020|Gomti Nagar|wa\.me/)
  })
  it('only creates print files for live shops, using the configured origin', async () => {
    vi.stubEnv('SITE_URL', 'https://example.org')
    try {
      for (const s of [
        demo,
        { ...shop, closed: true },
        { ...shop, published: false },
        { ...shop, until: 1 },
      ]) {
        expect(await posterCode(s, false)).toBeNull()
      }
      const code = (await posterCode(shop, true))!
      expect(code.url).toBe('https://example.org/hi/store/one-test')
      expect(code.png).toMatch(/^data:image\/png;base64,/)
      const output = renderToStaticMarkup(createElement(Poster, { shop, code, hi: true, local: false }))
      expect(output).toContain('DEMO-020')
      expect(output).toContain(code.url)
    } finally {
      vi.unstubAllEnvs()
    }
  })
})
it('hides saved WhatsApp after downgrade', () => {
  expect(html({ ...shop, tier: 'Basic' })).not.toContain('wa.me/')
})
