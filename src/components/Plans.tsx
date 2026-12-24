import Link from 'next/link'
import { Check } from 'lucide-react'
import { plans, type Tier } from '@/lib/model'
export default function Plans({ lang }: { lang: string }) {
  const h = lang === 'hi'
  const rows = h
    ? [
        [
          '2 डिज़ाइन',
          'Excel, CSV और Marg अपलोड',
          'QR कोड और पोस्टर',
          'अस्पताल के लिए PTR और PTC',
          '7 दिन का इतिहास',
        ],
        [
          'बेसिक की सभी सुविधाएँ',
          '6 डिज़ाइन, अपना लोगो और रंग',
          'WhatsApp संपर्क और रिमाइंडर',
          'विज़िट की गिनती',
          '90 दिन का इतिहास',
        ],
        [
          'स्टैंडर्ड की सभी सुविधाएँ',
          '12 डिज़ाइन, Pharmly का नाम हटाएँ',
          '5 कर्मचारी खाते',
          'सर्च रिपोर्ट और कम स्टॉक अलर्ट',
          'एक साल का इतिहास',
          'सेटअप में मदद और प्राथमिकता सहायता',
        ],
      ]
    : [
        [
          '2 storefront designs',
          'Excel, CSV and Marg file import',
          'QR code and printable poster',
          'Hospital PTR and PTC display',
          '7 days of update history',
        ],
        [
          'Everything in Basic',
          '6 designs, your logo and colours',
          'WhatsApp enquiries and reminders',
          'Website visitor analytics',
          '90 days of update history',
        ],
        [
          'Everything in Standard',
          '12 designs, remove Pharmly branding',
          '5 staff accounts',
          'Search insights and low-stock alerts',
          'One year of update history',
          'Assisted setup and priority support',
        ],
      ]
  return (
    <section id="pricing" className="wrap block">
      <div className="heading">
        <p className="eyebrow">{h ? 'सालाना प्लान' : 'Annual plans'}</p>
        <h2>{h ? 'अपना प्लान चुनें।' : 'One shop. One annual price.'}</h2>
        <p>
          {h
            ? 'पहले 7 दिन स्टैंडर्ड मुफ़्त। कार्ड की ज़रूरत नहीं।'
            : 'Try Standard free for 7 days. No card, no automatic charges.'}
        </p>
      </div>
      <div className="prices">
        {(Object.keys(plans) as Tier[]).map((tier, i) => (
          <article className="price" key={tier}>
            <div className="row">
              <h3>{tier}</h3>
              {i === 1 && <span>{h ? 'अनुशंसित' : 'Recommended'}</span>}
            </div>
            <div className="amount">
              ₹{plans[tier].price.toLocaleString('en-IN')} <small>{h ? '/वर्ष' : '/ year'}</small>
            </div>
            <b>
              {plans[tier].limit.toLocaleString('en-IN')} {h ? 'दवाओं तक' : 'medicine listings'}
            </b>
            <ul>
              {rows[i].map((text) => (
                <li key={text}>
                  <Check size={17} />
                  {text}
                </li>
              ))}
            </ul>
            <Link className={'btn ' + (i === 1 ? '' : 'secondary')} href={'/' + lang + '/register'}>
              {h ? '7 दिन मुफ़्त शुरू करें' : 'Start 7-day trial'}
            </Link>
          </article>
        ))}
      </div>
      <p className="fine">
        {h
          ? 'प्रारंभिक कीमतें। बड़ी सूची के लिए पहले संपर्क करें।'
          : 'Introductory pricing per pharmacy. More than 20,000 items? '}
        <Link href={'/' + lang + '/contact'}>{h ? 'संपर्क करें' : 'Talk to us'}</Link>
      </p>
    </section>
  )
}
