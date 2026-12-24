import { cache } from 'react'
import { notFound } from 'next/navigation'
import type { Metadata } from 'next'
import { findShop, local } from '@/lib/shops'
import { publicState, storePath, validSlug } from '@/lib/store'
import { languageLinks, origin, siteIsPublic } from '@/lib/web'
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
  const path = '/store/' + slug + (view === 'home' ? '' : '/' + view)
  const canonical = '/' + lang + path
  const title = s.profile.name + ' · ' + heading + ' · ' + s.profile.district
  const place = s.profile.name + ', ' + s.profile.district
  const description = hi
    ? {
        home: place + ' में दवाओं की उपलब्धता, फ़ार्मासिस्ट का विवरण और दुकान का पता देखें।',
        medicines: place + ' की दवा सूची में नाम या पैक से खोजें। जाने से पहले फ़ोन पर उपलब्धता की पुष्टि करें।',
        contact: place + ' का पता, फ़ोन नंबर और रास्ता देखें।',
      }[view]
    : {
        home: 'Check medicine availability, pharmacist details and the address of ' + place + '.',
        medicines:
          'Search the medicine list at ' +
          place +
          ' by name or pack. Call to confirm availability before visiting.',
        contact: 'Find the address, phone number and directions for ' + place + '.',
      }[view]
  const discoverable = slug !== 'sample' && Object.keys(await searchParams).length === 0
  const index = !local && siteIsPublic && discoverable
  return {
    title: { absolute: title },
    description,
    robots: { index, follow: index },
    alternates: {
      canonical,
      languages: discoverable ? languageLinks(path) : undefined,
    },
    openGraph: {
      type: 'website',
      title,
      description,
      url: canonical,
      locale: hi ? 'hi_IN' : 'en_IN',
      alternateLocale: hi ? 'en_IN' : 'hi_IN',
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
        <p>
          {hi ? 'दवा सूची फ़िलहाल उपलब्ध नहीं है।' : 'The medicine list is temporarily unavailable.'}
        </p>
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
    address: {
      '@type': 'PostalAddress',
      streetAddress: p.address,
      addressRegion: 'Uttar Pradesh',
      addressCountry: 'IN',
    },
    telephone: '+91' + p.phone,
    url: origin + storePath(lang, slug),
  }
  return (
    <main id="main">
      {view === 'home' && slug !== 'sample' && !local && siteIsPublic && (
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
