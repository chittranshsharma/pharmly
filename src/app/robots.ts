import { origin } from '@/lib/web'
import type { MetadataRoute } from 'next'
export default function robots(): MetadataRoute.Robots {
  const staging =
    process.env.PHARMLY_LOCAL === '1' || !process.env.SITE_URL || process.env.VERCEL_ENV === 'preview'
  return staging
    ? { rules: { userAgent: '*', disallow: '/' } }
    : {
        rules: { userAgent: '*', allow: '/', disallow: ['/api/', '/*/dashboard', '/*/ops'] },
        sitemap: origin + '/sitemap.xml',
      }
}
