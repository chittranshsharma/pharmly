import { cache } from 'react'
import { notFound } from 'next/navigation'
import type { Metadata } from 'next'
import { findShop, local } from '@/lib/shops'
import { publicState, storePath, validSlug } from '@/lib/store'
import Storefront, { type View } from './Storefront'

export type StoreRoute = {
  params: Promise<{ lang: string; slug: string }>
  searchParams: Promise<Record<string, string | string[] | undefined>>
}
const lookup = cache(async (slug: string) => (validSlug(slug) ? findShop(slug) : null))
export async function storeMetadata(
  { params, searchParams }: StoreRoute,
  view: View,
): Promise<Metadata> {
  const { lang, slug } = await params
  const s = await lookup(slug)
  const hi = lang === 'hi'
  if (!s || publicState(s) !== 'live')
    return {
      title: { absolute: hi ? 'दुकान उपलब्ध नहीं है' : 'Store unavailable' },
      description: null,
      robots: { index: false, follow: false },
      icons: [],
    }
  const heading =
    view === 'home'
      ? hi
        ? 'फ़ार्मेसी'
        : 'Pharmacy'
      : view === 'medicines'
        ? hi
          ? 'दवाएँ'
          : 'Medicines'
        : hi
          ? 'संपर्क'
          : 'Contact'
  const url = (language: string) => storePath(language, slug) + (view === 'home' ? '' : '/' + view)
  const canonical = url(lang)
  const title = s.profile.name + ' · ' + heading + ' · ' + s.profile.district
  const description = hi
    ? s.profile.name +
      ' की ' +
      (view === 'contact' ? 'संपर्क जानकारी और पता' : 'दवाओं की सूची, उपलब्धता और फ़ार्मासिस्ट का विवरण') +
      ' देखें।'
    : 'View ' +
      (view === 'contact'
        ? 'contact details and directions for '
        : 'medicine availability and pharmacist details at ') +
      s.profile.name +
      ' in ' +
      s.profile.district +
      '.'
  const index =
    !local &&
    process.env.VERCEL_ENV !== 'preview' &&
    !!process.env.SITE_URL &&
    slug !== 'sample' &&
    Object.keys(await searchParams).length === 0
  return {
    title: { absolute: title },
    description,
    robots: { index, follow: index },
    alternates: {
      canonical,
      languages: {
        'en-IN': url('en'),
        'hi-IN': url('hi'),
        'x-default': url('en'),
      },
    },
    openGraph: {
      type: 'website',
      title,
      description,
      url: canonical,
      locale: hi ? 'hi_IN' : 'en_IN',
    },
    ...(s.tier === 'Premium' ? { icons: [] } : {}),
    referrer: 'same-origin',
  }
}
export async function renderStore({ params }: StoreRoute, view: View) {
  const { lang, slug } = await params
  const shop = await lookup(slug)
  const state = publicState(shop)
  if (!shop || state === 'hidden' || !['hi', 'en'].includes(lang)) notFound()
  const hi = lang === 'hi'
  if (state === 'expired')
    return (
      <main className="panel stack" style={{ maxWidth: 540, margin: '10vh auto' }}>
        <h1>{shop.profile.name}</h1>
        <p>{hi ? 'दवा सूची फ़िलहाल उपलब्ध नहीं है।' : 'The medicine list is temporarily unavailable.'}</p>
        {shop.profile.phone && (
          <a className="btn" href={'tel:+91' + shop.profile.phone}>
            {hi ? 'फ़ोन करें' : 'Call shop'} · {shop.profile.phone}
          </a>
        )}
      </main>
    )
  const p = shop.profile
  const schema = {
    '@context': 'https://schema.org',
    '@type': 'Pharmacy',
    name: p.name,
    address: p.address,
    telephone: '+91' + p.phone,
    url: new URL(storePath(lang, slug), process.env.SITE_URL || 'http://localhost:3000').href,
  }
  return (
    <main id="main">
      {view === 'home' && slug !== 'sample' && !local && process.env.SITE_URL && (
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: JSON.stringify(schema).replace(/</g, '\\u003c'),
          }}
        />
      )}
      <Storefront shop={shop} hi={hi} view={view} />
    </main>
  )
}
