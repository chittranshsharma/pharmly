import { ownerShop } from '@/lib/storeOwner'
import { plans, status } from '@/lib/model'
import type { Route } from '@/lib/web'
import { Store, Package, QrCode, ArrowRight, ChevronRight, Palette } from 'lucide-react'
import Link from 'next/link'
export default async function Page({ params }: Route) {
  const now = new Date().getTime()
  const { lang } = await params,
    h = lang === 'hi',
    s = await ownerShop(lang),
    base = '/' + lang + '/dashboard'
  const live = status(s) === 'live',
    expired = s.until <= now,
    days = Math.ceil((s.until - now) / 86400000)
  const t = (a: string, b: string) => (h ? b : a)
  const due = s.checked + 7 * 86400000
  const href = expired
    ? '/plan'
    : !s.slug
      ? '/store'
      : !s.items.length
        ? '/stock'
        : !live
          ? '/store'
          : '/preview'
  return (
    <div className="stack">
      <section className="dashLead">
        <strong>
          {s.tier} {s.trial ? t('trial', 'ट्रायल') : ''} •{' '}
          {expired ? t('Expired', 'समाप्त') : days + t(' days left', ' दिन बाकी')}
        </strong>
        <h1 style={{ marginTop: 14 }}>
          {expired
            ? t('Choose a plan', 'प्लान चुनें')
            : live
              ? t('Your shop is online', 'दुकान ऑनलाइन है')
              : t('Set up your pharmacy', 'अपनी फ़ार्मेसी बनाएँ')}
        </h1>
        <p>
          {expired
            ? t('Renew to restore your public listings.', 'सूची फिर से शुरू करने के लिए रिन्यू करें।')
            : t(
                'Manage your public profile, medicine list and counter QR in one place.',
                'दुकान का विवरण, दवाओं की सूची और QR यहाँ संभालें।',
              )}
        </p>
        <Link href={base + href} className="btn secondary">
          {expired
            ? t('View plans', 'प्लान देखें')
            : !s.slug
              ? t('Add store details', 'दुकान का विवरण जोड़ें')
              : !s.items.length
                ? t('Add stock', 'स्टॉक जोड़ें')
                : !live
                  ? t('Review store', 'दुकान की समीक्षा')
                  : t('Preview store', 'दुकान देखें')}{' '}
          <ArrowRight size={18} />
        </Link>
      </section>
      <div className="grid2">
        <div className="panel">
          <h2>{t('Your storefront', 'आपकी दुकान')}</h2>
          {[Store, Package, Palette, QrCode].map((I, i) => (
            <Link
              href={base + ['/store', '/stock', '/appearance', '/qr'][i]}
              key={i}
              className="dashAction"
            >
              <I />
              <div>
                <h3>
                  {
                    [
                      t('Store details', 'दुकान का विवरण'),
                      t('Stock list', 'स्टॉक सूची'),
                      t('Appearance', 'डिज़ाइन'),
                      t('QR & poster', 'QR और पोस्टर'),
                    ][i]
                  }
                </h3>
                <p>
                  {
                    [
                      s.profile.name || t('Add licences and pharmacist', 'लाइसेंस और फ़ार्मासिस्ट जोड़ें'),
                      s.items.length + ' / ' + plans[s.tier].limit,
                      t('Choose from ', 'डिज़ाइन की संख्या ') + plans[s.tier].layouts + t(' designs', ''),
                      t('Print a sign for your counter', 'काउंटर के लिए पोस्टर छापें'),
                    ][i]
                  }
                </p>
              </div>
              <ChevronRight size={18} style={{ marginLeft: 'auto' }} />
            </Link>
          ))}
        </div>
        <div className="stack">
          <section className="panel stack">
            <h2>{t('Stock updates', 'स्टॉक अपडेट')}</h2>
            <p className="muted">
              {s.checked
                ? due <= now
                  ? t('A full stock update is due.', 'पूरी सूची अपडेट करें।')
                  : t('Next check by ', 'अगली जाँच ') +
                    new Date(due).toLocaleDateString('en-IN', { timeZone: 'Asia/Kolkata' })
                : t(
                    'Import an Excel or CSV export, or add your first medicine by hand.',
                    'Excel या CSV अपलोड करें या एक दवा जोड़ें।',
                  )}
            </p>
            <Link className="btn secondary" href={base + '/stock'}>
              {t('Manage stock', 'स्टॉक देखें')}
            </Link>
          </section>
          <section className="panel stack">
            <h2>{t('Need a hand?', 'मदद चाहिए?')}</h2>
            <Link className="eyebrow" href={'/' + lang + '/guides'}>
              {t('Read the setup guides', 'गाइड पढ़ें')} <ArrowRight size={16} />
            </Link>
            <Link href={'/' + lang + '/contact'}>{t('Contact Sunniva AI', 'संपर्क करें')}</Link>
          </section>
        </div>
      </div>
    </div>
  )
}
