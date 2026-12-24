import { plans } from '@/lib/model'
import { origin, support, supportNumber } from '@/lib/web'

export default function SiteSchema({
  lang,
  path = '',
}: {
  lang: string
  path?: '' | '/contact' | '/about' | '/pricing'
}) {
  const base = origin + '/' + lang
  const hi = lang === 'hi'
  const publisher = { '@id': origin + '/#sunniva' }
  const site = { '@id': origin + '/#website' }
  const app = { '@id': origin + '/#pharmly' }
  const graph = [
    {
      '@type': 'Organization',
      ...publisher,
      name: 'Sunniva AI',
      url: 'https://www.sunniva.info/',
      contactPoint: {
        '@type': 'ContactPoint',
        telephone: '+' + supportNumber,
        contactType: 'sales',
        email: support,
        url: base + '/contact',
        areaServed: 'IN',
      },
    },
    {
      '@type': 'WebSite',
      ...site,
      name: 'Pharmly',
      url: origin,
      publisher,
      inLanguage: ['en-IN', 'hi-IN'],
    },
    {
      '@type': path === '/contact' ? 'ContactPage' : path === '/about' ? 'AboutPage' : 'WebPage',
      '@id': base + path + '#page',
      url: base + path,
      isPartOf: site,
      inLanguage: lang + '-IN',
      mainEntity: path === '/contact' || path === '/about' ? publisher : app,
    },
  ]
  const software = {
    '@type': 'WebApplication',
    ...app,
    name: 'Pharmly',
    url: base,
    description: hi
      ? 'मेडिकल स्टोर की वेबसाइट बनाएँ, दवाओं की सूची डालें और ग्राहकों को QR कोड दिखाएँ।'
      : 'Create a pharmacy website in English and Hindi, publish a medicine list and share it with a counter QR code.',
    applicationCategory: 'BusinessApplication',
    operatingSystem: 'Web',
    publisher,
    inLanguage: ['en-IN', 'hi-IN'],
    image: origin + '/share.jpg',
    offers: Object.entries(plans).map(([name, plan]) => ({
      '@type': 'Offer',
      name: 'Pharmly ' + name,
      price: plan.price,
      priceCurrency: 'INR',
      url: base + '/pricing#' + name.toLowerCase(),
      priceSpecification: {
        '@type': 'UnitPriceSpecification',
        price: plan.price,
        priceCurrency: 'INR',
        billingDuration: 'P1Y',
      },
    })),
  }
  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{
        __html: JSON.stringify({
          '@context': 'https://schema.org',
          '@graph': path === '/about' || path === '/contact' ? graph : [...graph, software],
        }).replace(/</g, '\\u003c'),
      }}
    />
  )
}
