import type { Metadata } from 'next'
export type Route = { params: Promise<{ lang: string }> }
export function meta(
  lang: string,
  path: string,
  title: string,
  description: string,
  index = true,
): Metadata {
  const url = '/' + lang + path
  const live =
    index &&
    !!process.env.SITE_URL &&
    process.env.PHARMLY_LOCAL !== '1' &&
    process.env.VERCEL_ENV !== 'preview'
  return {
    title,
    description,
    robots: { index: live, follow: live },
    alternates: {
      canonical: url,
      languages: { 'en-IN': '/en' + path, 'hi-IN': '/hi' + path, 'x-default': '/en' + path },
    },
    openGraph: {
      title,
      description,
      url,
      images: ['/counter.webp'],
      locale: lang === 'hi' ? 'hi_IN' : 'en_IN',
      siteName: 'Pharmly',
    },
  }
}
export const origin = process.env.SITE_URL || 'http://localhost:3000'
export const support = process.env.SUPPORT_EMAIL || 'mail@sunniva.info'
export const supportNumber = process.env.SUPPORT_NUMBER?.replace(/\D/g, '')
