import { origin } from '@/lib/web'
import { publicStores } from '@/lib/shops'
import { guides } from '@/lib/guides'
import { slugify } from '@/lib/districts'
import type { MetadataRoute } from 'next'
export const dynamic = 'force-dynamic'
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  if (!process.env.SITE_URL || process.env.PHARMLY_LOCAL === '1' || process.env.VERCEL_ENV === 'preview')
    return []
  const stores = await publicStores()
  const counts = new Map<string, number>()
  for (const s of stores) counts.set(s.district, 1 + (counts.get(s.district) || 0))
  const paths = [
    '',
    '/pricing',
    '/contact',
    '/about',
    '/fsda',
    '/districts',
    '/guides',
    ...guides.map((g) => '/guides/' + g.slug),
    ...Array.from(counts)
      .filter(([, n]) => n >= 3)
      .map(([d]) => '/districts/' + slugify(d)),
    ...stores.flatMap((s) => ['', '/medicines', '/contact'].map((p) => '/store/' + s.slug + p)),
  ]
  return paths.flatMap((p) =>
    ['en', 'hi'].map((l) => ({
      url: origin + '/' + l + p,
      alternates: {
        languages: {
          'en-IN': origin + '/en' + p,
          'hi-IN': origin + '/hi' + p,
          'x-default': origin + '/en' + p,
        },
      },
    })),
  )
}
