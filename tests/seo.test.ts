import { it, expect } from 'vitest'
import { guides } from '@/lib/guides'
import { districts, slugify } from '@/lib/districts'
import { meta } from '@/lib/web'
import sitemap from '@/app/sitemap'
it('has distinct district routes and bilingual printable content', () => {
  expect(new Set(districts.map(slugify)).size).toBe(75)
  expect(new Set(guides.map((g) => g.slug)).size).toBe(9)
  for (const g of guides) {
    expect(g.en.title).not.toBe(g.hi.title)
    expect(g.en.steps.length).toBeGreaterThan(1)
    expect(g.hi.steps.length).toBe(g.en.steps.length)
  }
})
it('local sitemap excludes test records and metadata has reciprocal links', async () => {
  expect(await sitemap()).toEqual([])
  const en = meta('en', '/guides', 'Title', 'Description')
  const hi = meta('hi', '/guides', 'Title', 'Description')
  expect(en.alternates?.languages).toEqual(hi.alternates?.languages)
  expect(en.alternates?.canonical).toBe('/en/guides')
  expect(hi.alternates?.canonical).toBe('/hi/guides')
})
