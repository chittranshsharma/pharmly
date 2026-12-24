import { ownerShop } from '@/lib/storeOwner'
import { plans, status } from '@/lib/model'
import type { Route } from '@/lib/web'
import { Store, Package, QrCode, ArrowRight, ChevronRight, Palette } from 'lucide-react'
import Enquiry from '@/components/Enquiry'
import Link from 'next/link'
export default async function Page({ params }: Route) {
  const now = new Date().getTime()
  const { lang } = await params,
    h = lang === 'hi',
    s = await ownerShop(lang),
    base = '/' + lang + '/dashboard'
  const state = status(s, now)
  const live = state === 'live',
    expired = s.until <= now,
    days = Math.ceil((s.until - now) / 86400000)
  const t = (a: string, b: string) => (h ? b : a)
  const due = s.checked + 7 * 86400000
  function nextAction() {
    if (expired)
      return [
        '/plan',
        t('Choose a plan', 'प्लान चुनें'),
        t('Renew to show your website to customers again.', 'वेबसाइट फिर से दिखाने के लिए प्लान लें।'),
        t('View plans', 'प्लान देखें'),
      ]
    if (state === 'held')
      return [
        '/store',
        t('Your website is on hold', 'वेबसाइट अभी बंद है'),
        t(
          'Check your licence dates. Contact us if you need help.',
          'लाइसेंस की तारीख जाँचें। मदद के लिए हमसे संपर्क करें।',
        ),
        t('Check store details', 'दुकान की जानकारी जाँचें'),
      ]
    if (!s.slug)
      return [
        '/store',
        t('First, tell us about your shop', 'पहले दुकान की जानकारी भरें'),
        t(
          'Keep your drug licence and pharmacist’s photo ready. Next, add your medicines. You choose when customers can see your website.',
          'लाइसेंस और फ़ार्मासिस्ट की फ़ोटो तैयार रखें। फिर दवाएँ जोड़ें। वेबसाइट कब दिखानी है, यह आप तय करेंगे।',
        ),
        t('Add store details', 'दुकान की जानकारी भरें'),
      ]
    if (!s.items.length)
      return [
        '/stock',
        t('Add your first medicine', 'पहली दवा जोड़ें'),
        t(
          'Type a medicine name or upload your full list from Excel.',
          'दवा का नाम लिखें या Excel से पूरी सूची डालें।',
        ),
        t('Add medicines', 'दवाएँ जोड़ें'),
      ]
    if (live)
      return [
        '/preview',
        t('Your shop is online', 'दुकान ऑनलाइन है'),
        t(
          'Check your website, then print the QR code to display at the counter.',
          'वेबसाइट देखें और काउंटर पर लगाने के लिए QR कोड छापें।',
        ),
        t('View website', 'वेबसाइट देखें'),
      ]
    if (s.approved)
      return [
        '/store',
        t('Ready to show your website?', 'वेबसाइट दिखाने के लिए तैयार हैं?'),
        t(
          'Check your details, then choose “Publish website” to let customers see it.',
          'जानकारी जाँचें। फिर ग्राहकों को वेबसाइट दिखाने के लिए “प्रकाशित करें” दबाएँ।',
        ),
        t('Review store', 'दुकान की जानकारी जाँचें'),
      ]
    return [
      '/preview',
      t('Your details are under review', 'आपकी जानकारी की जाँच चल रही है'),
      t('You can check the website privately while you wait.', 'अभी आप अपनी वेबसाइट खुद देख सकते हैं।'),
      t('Preview website', 'वेबसाइट देखें'),
    ]
  }
  const [href, title, body, label] = nextAction()
  return (
    <div className="stack">
      <section className="dashLead">
        <strong>
          {s.tier} {s.trial ? t('trial', 'ट्रायल') : ''} •{' '}
          {expired ? t('Expired', 'समाप्त') : days + t(' days left', ' दिन बाकी')}
        </strong>
        <h1 style={{ marginTop: 14 }}>{title}</h1>
        <p>{body}</p>
        <Link href={base + href} className="btn secondary">
          {label} <ArrowRight size={18} />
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
                      t('Choose from ', 'डिज़ाइन की संख्या ') +
                        plans[s.tier].layouts +
                        t(' designs', ''),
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
            <Enquiry hi={h} />
          </section>
        </div>
      </div>
    </div>
  )
}
