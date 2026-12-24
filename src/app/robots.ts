import { origin, siteIsPublic } from '@/lib/web'
import type { MetadataRoute } from 'next'
export const dynamic = 'force-dynamic'
export default function robots(): MetadataRoute.Robots {
  if (!siteIsPublic) return { rules: { userAgent: '*', disallow: '/' } }
  return {
    rules: {
      userAgent: '*',
      allow: '/',
      disallow: ['/api/', '/en/dashboard', '/hi/dashboard', '/en/ops', '/hi/ops'],
    },
    sitemap: origin + '/sitemap.xml',
  }
}
