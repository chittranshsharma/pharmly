import type { Metadata } from 'next'
export type Route = { params: Promise<{ lang: string }> }
const site = new URL(process.env.SITE_URL || 'http://localhost:3000')
export const origin = site.origin
export const siteIsPublic =
  site.protocol === 'https:' &&
  !['localhost', '127.0.0.1', '[::1]'].includes(site.hostname) &&
  process.env.PHARMLY_LOCAL !== '1' &&
  (!process.env.VERCEL_ENV || process.env.VERCEL_ENV === 'production')

export function languageLinks(path: string, base = '') {
  return {
    'en-IN': base + '/en' + path,
    'hi-IN': base + '/hi' + path,
    'x-default': base + '/en' + path,
  }
}

export function meta(
  lang: string,
  path: string,
  title: string,
  description: string,
  index = true,
): Metadata {
  const url = '/' + lang + path
  const live = index && siteIsPublic
  const images = [
    {
      url: origin + '/share.jpg',
      width: 1200,
      height: 630,
      alt: 'Pharmly by Sunniva AI',
    },
  ]
  return {
    title,
    description,
    robots: live
      ? { index: true, follow: true, 'max-image-preview': 'large' }
      : { index: false, follow: false },
    alternates: {
      canonical: url,
      languages: index ? languageLinks(path) : undefined,
    },
    openGraph: {
      type: path.startsWith('/guides/') ? 'article' : 'website',
      title,
      description,
      url,
      images,
      locale: lang === 'hi' ? 'hi_IN' : 'en_IN',
      alternateLocale: lang === 'hi' ? 'en_IN' : 'hi_IN',
      siteName: 'Pharmly',
    },
    twitter: { card: 'summary_large_image', title, description, images },
  }
}
export const support = process.env.SUPPORT_EMAIL || 'mail@sunniva.info'
export const supportNumber = process.env.SUPPORT_NUMBER?.replace(/\D/g, '') || '918081138435'
export const supportDisplay = '+' + supportNumber.replace(/^91(\d{5})(\d{5})$/, '91 $1 $2')
