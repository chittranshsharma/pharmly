import Enquiry, { Call } from '@/components/Enquiry'
import Navigation from '@/components/Navigation'
import { Brand } from '@/components/Brand'
import Link from 'next/link'
import type { Route } from '@/lib/web'
import './site.css'
export default async function Site({ params, children }: Route & { children: React.ReactNode }) {
  const { lang } = await params,
    h = lang === 'hi'
  return (
    <div className="marketing">
      <a className="skip" href="#content">
        {h ? 'सीधे सामग्री पर' : 'Skip to content'}
      </a>
      <Navigation lang={lang} contact={<Enquiry hi={h} fixed />} />
      <main id="content">{children}</main>
      <footer className="foot no-print">
        <div className="wrap">
          <div>
            <Brand lang={lang} />
            <p>{h ? 'Sunniva AI का उत्पाद' : 'A product of Sunniva AI'}</p>
            <Call hi={h} />
          </div>
          <nav aria-label={h ? 'अन्य पेज' : 'Footer'}>
            {[
              ['about', h ? 'हमारे बारे में' : 'About'],
              ['store/sample', h ? 'डेमो' : 'Sample store'],
              ['pricing', h ? 'कीमत' : 'Pricing'],
              ['districts', h ? 'ज़िले' : 'UP directory'],
              ['guides', h ? 'गाइड' : 'Guides'],
              ['fsda', h ? 'एफएसडीए' : 'UP FSDA'],
              ['contact', h ? 'संपर्क' : 'Support'],
              ['privacy', h ? 'गोपनीयता' : 'Privacy'],
              ['terms', h ? 'शर्तें' : 'Terms'],
              ['refunds', h ? 'रिफ़ंड' : 'Refunds'],
              ['delivery', h ? 'डिलीवरी' : 'Digital delivery'],
            ].map(([k, t]) => (
              <Link href={'/' + lang + '/' + k} key={k}>
                {t}
              </Link>
            ))}
          </nav>
        </div>
        <div className="wrap bottom">
          © 2026 Sunniva AI{' '}
          <span>
            {h
              ? 'स्वतंत्र सेवा। दवाओं की ऑनलाइन बिक्री नहीं।'
              : 'Independent software service. No online medicine sales.'}
          </span>
        </div>
      </footer>
    </div>
  )
}
