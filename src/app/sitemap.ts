import { languageLinks, origin, siteIsPublic } from '@/lib/web'
import { listings, minimumDistrictListings } from './[lang]/(site)/districts/listings'
import { guides } from '@/lib/guides'
import { slugify } from '@/lib/districts'
import type { MetadataRoute } from 'next'
export const dynamic = 'force-dynamic'
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  if (!siteIsPublic) return []
  const directory = await listings()
  const paths = [
    '',
    '/pricing',
    '/contact',
    '/about',
    '/fsda',
    '/guides',
    ...guides.map((g) => '/guides/' + g.slug),
  ]
  if (directory.size) paths.push('/districts')
  for (const [district, stores] of directory) {
    if (stores.length >= minimumDistrictListings) paths.push('/districts/' + slugify(district))
    for (const { slug } of stores) {
      const path = '/store/' + slug
      paths.push(path, path + '/medicines', path + '/contact')
    }
  }
  return paths.flatMap((p) =>
    ['en', 'hi'].map((l) => ({
      url: origin + '/' + l + p,
      alternates: { languages: languageLinks(p, origin) },
    })),
  )
}
