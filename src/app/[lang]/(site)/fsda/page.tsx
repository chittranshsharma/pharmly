import Link from 'next/link'
import { meta, origin, type Route } from '@/lib/web'
import Print from '../guides/Print'
import styles from '../guides/guides.module.css'

const release =
  'https://information.up.gov.in/admin/UploadDocument/OtherPress/compressed_3c9436ef-2fba-4503-9d72-81340ec9eba5.pdf#page=2'
const sourceDate = '2026-11-24'
const checked = '2026-12-24'
const copy = (hi: boolean) =>
  hi
    ? {
        title: 'यूपी एफएसडीए 2026 और मेडिकल स्टोर की वेबसाइट',
        description:
          'यूपी की 2026 की प्रेस विज्ञप्ति में मेडिकल स्टोर की वेबसाइट, लाइसेंस और दवाओं की सूची पर क्या लिखा है? जानें कि अपने ज़िले में किन बातों की पुष्टि करें।',
      }
    : {
        title: 'UP FSDA 2026 and pharmacy websites',
        description:
          'What the 2026 UP FSDA press coverage says about pharmacy websites, licences and stock lists, and which details to check with your district drug authority.',
      }
export async function generateMetadata({ params }: Route) {
  const { lang } = await params
  const { title, description } = copy(lang === 'hi')
  return meta(lang, '/fsda', title, description)
}
export default async function Page({ params }: Route) {
  const { lang } = await params,
    hi = lang === 'hi'
  const t = (en: string, hiText: string) => (hi ? hiText : en)
  return (
    <article className={'article ' + styles.guide}>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify({
            '@context': 'https://schema.org',
            '@type': 'WebPage',
            url: origin + '/' + lang + '/fsda',
            name: copy(hi).title,
            description: copy(hi).description,
            inLanguage: lang + '-IN',
            citation: release,
            lastReviewed: checked,
            publisher: { '@type': 'Organization', name: 'Sunniva AI' },
          }).replace(/</g, '\\u003c'),
        }}
      />
      <header>
        <span className="eyebrow">
          {t('Source check', 'स्रोत की जाँच')} ·{' '}
          <time dateTime={checked}>{t('24 December 2026', '24 दिसंबर 2026')}</time>
        </span>
        <h1>{copy(hi).title}</h1>
        <p>
          {t(
            'Pharmly is an independent software service. This page offers background only. It cannot establish legal duties, a deadline or government approval.',
            'Pharmly एक स्वतंत्र सॉफ़्टवेयर सेवा है। यह पेज केवल पृष्ठभूमि बताता है। इससे कोई कानूनी दायित्व, समय सीमा या सरकारी स्वीकृति तय नहीं होती।',
          )}
        </p>
      </header>
      <section>
        <h2>{t('What the source discusses', 'स्रोत में किन विषयों का ज़िक्र है')}</h2>
        <p>
          {t(
            'An indexed release from the Uttar Pradesh Information and Public Relations Department dated ',
            'उत्तर प्रदेश सूचना एवं जनसंपर्क विभाग की ',
          )}
          <time dateTime={sourceDate}>{t('24 November 2026', '24 नवंबर 2026')}</time>
          {t(
            ' refers to a Food Safety and Drug Administration order dated 1 October 2026. It discusses pharmacy websites, licence and pharmacist details, premises addresses, stock updates and access to the page at the counter. It separately discusses purchase and sale prices in certain hospital pharmacy settings.',
            ' की सूचीबद्ध प्रेस विज्ञप्ति में खाद्य सुरक्षा एवं औषधि प्रशासन के 1 अक्टूबर 2026 के आदेश का उल्लेख है। इसमें फ़ार्मेसी की वेबसाइट, लाइसेंस और फ़ार्मासिस्ट के विवरण, परिसर का पता, स्टॉक में बदलाव और काउंटर पर वेबसाइट तक पहुँच की चर्चा है। कुछ अस्पताल फ़ार्मेसियों के खरीद और बिक्री मूल्यों का अलग से ज़िक्र है।',
          )}{' '}
          <a href={release} rel="noreferrer">
            {t(
              'UP government press release, page 2 (Hindi PDF)',
              'यूपी सरकार की प्रेस विज्ञप्ति, पृष्ठ 2 (हिंदी PDF)',
            )}
          </a>
        </p>
      </section>
      <aside className={styles.note}>
        <strong>{t('Verification is incomplete', 'सत्यापन अधूरा है')}</strong>
        <p>
          {t(
            'The indexed extract was available, but the direct PDF link could not be opened during this check. We have not verified the signed order, amendments or current applicability. Ask the relevant district drug authority for a current signed copy and any later directions.',
            'सूचीबद्ध अंश उपलब्ध था, लेकिन जाँच के समय सीधा PDF लिंक नहीं खुला। हस्ताक्षरित आदेश, संशोधन और वर्तमान लागू स्थिति की पुष्टि नहीं हुई है। अपने ज़िले के संबंधित औषधि प्राधिकारी से मौजूदा हस्ताक्षरित प्रति और बाद के निर्देश माँगें।',
          )}
        </p>
      </aside>
      <section>
        <h2>{t('Questions to ask before publishing', 'प्रकाशित करने से पहले क्या पूछें')}</h2>
        <ol>
          <li>
            {t(
              'Which current directions cover this premises, licence and type of pharmacy?',
              'इस परिसर, लाइसेंस और फ़ार्मेसी के प्रकार पर कौन से मौजूदा निर्देश लागू हैं?',
            )}
          </li>
          <li>
            {t(
              'Which details should be public and what permissions are needed for personal information and photographs?',
              'कौन से विवरण सार्वजनिक करने हैं और निजी जानकारी व फ़ोटो के लिए क्या अनुमति चाहिए?',
            )}
          </li>
          <li>
            {t(
              'Which stock fields, update interval and access method apply here?',
              'यहाँ स्टॉक के कौन से विवरण, अपडेट की आवृत्ति और वेबसाइट तक पहुँच का कौन सा तरीका लागू है?',
            )}
          </li>
          <li>
            {t(
              'For a hospital pharmacy, what price information and pack units, if any, should appear?',
              'अस्पताल फ़ार्मेसी में यदि मूल्य दिखाने हैं तो कौन से मूल्य और पैक की कौन सी इकाई रखनी है?',
            )}
          </li>
        </ol>
      </section>
      <p>
        {t('For software help, see the ', 'सॉफ़्टवेयर की सहायता के लिए ')}
        <Link href={'/' + lang + '/guides'}>{t('Pharmly setup guides', 'Pharmly गाइड देखें')}</Link>.
      </p>
      <Print hi={hi} />
    </article>
  )
}
