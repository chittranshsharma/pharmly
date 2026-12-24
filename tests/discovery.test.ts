import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { demo } from '@/lib/demo'
import { list, read } from '@/lib/db'
import type { Shop } from '@/lib/model'

vi.mock('@/lib/db', () => ({ local: false, list: vi.fn(), read: vi.fn() }))
const base = 'https://pharmly.example'
const store = (slug: string, district = 'Lucknow') => ({
  ...demo,
  id: slug,
  slug,
  profile: { ...demo.profile, name: slug, district },
})
function shops(...rows: Shop[]) {
  vi.mocked(list).mockResolvedValue(rows.map((value) => ({ key: 'shop:' + value.id, value })))
}
beforeEach(() => {
  vi.resetModules()
  vi.stubEnv('SITE_URL', base + '/')
  vi.stubEnv('PHARMLY_LOCAL', '0')
  vi.stubEnv('VERCEL_ENV', 'production')
  vi.stubEnv('SUPPORT_NUMBER', '')
  shops()
})
afterEach(() => {
  vi.unstubAllEnvs()
  vi.clearAllMocks()
})

it('publishes consistent canonical, social preview and localized links on the public origin', async () => {
  const { meta, supportNumber, supportDisplay } = await import('@/lib/web')
  const robots = (await import('@/app/robots')).default()
  const entries = await (await import('@/app/sitemap')).default()
  expect(robots.sitemap).toBe(base + '/sitemap.xml')
  expect(supportNumber).toBe('918081138435')
  expect(supportDisplay).toBe('+91 80811 38435')
  const urls = new Set(entries.map((s) => s.url))
  expect(urls.size).toBe(entries.length)
  const text = await (await import('@/app/llms.txt/route')).GET().text()
  const pages = [...text.matchAll(/\]\((https:[^)]+)\)/g)].map((match) => match[1])
  expect(pages).toHaveLength(28)
  for (const page of pages) expect(urls.has(page)).toBe(true)
  expect(urls.has(base + '/en/districts')).toBe(false)
  for (const { url, alternates } of entries) {
    const [, lang] = new URL(url).pathname.split('/')
    const path = url.slice((base + '/' + lang).length)
    const page = meta(lang, path, 'Title', 'Summary')
    expect(base + page.alternates?.canonical).toBe(url)
    const links = Object.entries(page.alternates!.languages!).map(([key, link]) => [
      key,
      base + link,
    ])
    expect(alternates?.languages).toEqual(Object.fromEntries(links))
    for (const [, link] of links) expect(urls.has(link)).toBe(true)
    expect(page.openGraph?.images).toEqual([
      expect.objectContaining({
        url: base + '/share.jpg',
        width: 1200,
        height: 630,
        alt: 'Pharmly by Sunniva AI',
      }),
    ])
    expect(page.twitter).toMatchObject({ card: 'summary_large_image' })
  }
})

it.each([
  ['preview', base],
  ['development', base],
  ['production', 'http://localhost:3000'],
  ['production', ''],
])('blocks discovery on %s with origin %s', async (environment, url) => {
  vi.stubEnv('VERCEL_ENV', environment)
  vi.stubEnv('SITE_URL', url)
  const { meta } = await import('@/lib/web')
  expect(meta('hi', '', 'Title', 'Summary').robots).toMatchObject({ index: false })
  expect((await import('@/app/robots')).default().rules).toMatchObject({ disallow: '/' })
  expect(await (await import('@/app/sitemap')).default()).toEqual([])
  expect(list).not.toHaveBeenCalled()
})

it('lists only live stores and populated district pages, excluding directory search results', async () => {
  shops(
    store('dashboard'),
    store('ops'),
    store('third'),
    store('fourth', 'Agra'),
    { ...store('expired'), until: 1 },
    { ...store('draft'), published: false },
    { ...store('held'), held: true },
    demo,
  )
  const { generateMetadata } = await import('@/app/[lang]/(site)/districts/page')
  const params = Promise.resolve({ lang: 'hi' })
  const search = await generateMetadata({ params, searchParams: Promise.resolve({ q: 'Agra' }) })
  expect(search.robots).toMatchObject({ index: false })
  expect(search.alternates?.canonical).toBe('/hi/districts')
  const paths = (await (await import('@/app/sitemap')).default()).map(
    (s) => new URL(s.url).pathname,
  )
  expect(paths).toContain('/hi/districts')
  expect(paths).toContain('/en/districts/lucknow')
  expect(paths).toContain('/hi/store/fourth/medicines')
  expect(paths).not.toContain('/en/districts/agra')
  expect(paths.join(' ')).not.toMatch(/sample|expired|draft|held/)
  const district = await import('@/app/[lang]/(site)/districts/[district]/page')
  for (const [slug, index] of [
    ['agra', false],
    ['lucknow', true],
  ] as const) {
    const result = await district.generateMetadata({
      params: Promise.resolve({ lang: 'en', district: slug }),
    })
    expect(result.robots).toMatchObject({ index })
    expect(result.alternates?.canonical).toBe('/en/districts/' + slug)
  }
  expect(JSON.stringify((await import('@/app/robots')).default())).not.toMatch(
    /\*\/(dashboard|ops)/,
  )
})

it('keeps store descriptions distinct, without marketing branding or indexed queries', async () => {
  const { storeMetadata } = await import('@/components/shop/StorePage')
  vi.mocked(read).mockImplementation(async (key) =>
    key === 'slug:third' ? 'third' : store('third'),
  )
  const params = Promise.resolve({ slug: 'third', lang: 'en' })
  const route = { params, searchParams: Promise.resolve({}) }
  const home = await storeMetadata(route, 'home')
  const medicines = await storeMetadata(route, 'medicines')
  expect(home.robots).toMatchObject({ index: true })
  expect(home.description).not.toBe(medicines.description)
  expect(JSON.stringify(home)).not.toMatch(/share.jpg|918081138435/)
  const query = await storeMetadata(
    { params, searchParams: Promise.resolve({ q: 'test' }) },
    'medicines',
  )
  expect(query.robots).toMatchObject({ index: false })
})
