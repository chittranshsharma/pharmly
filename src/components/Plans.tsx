import Link from 'next/link'
import { Check } from 'lucide-react'
import { plans, type Tier } from '@/lib/model'
export default function Plans({ lang, page = false }: { lang: string; page?: boolean }) {
  const Title = page ? 'h1' : 'h2'
  const Sub = page ? 'h2' : 'h3'
  const h = lang === 'hi'
  const rows = h
    ? [
        [
          '2 डिज़ाइन',
          'Excel, CSV और Marg अपलोड',
          'QR कोड और पोस्टर',
          'अस्पताल की खरीद और बिक्री की कीमतें',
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
          '2 website designs',
          'Upload Excel, CSV or Marg files',
          'QR code and printable poster',
          'Show hospital purchase and selling prices',
          '7 days of update history',
        ],
        [
          'Everything in Basic',
          '6 designs, your logo and colours',
          'WhatsApp enquiries and reminders',
          'See how many people visited',
          '90 days of update history',
        ],
        [
          'Everything in Standard',
          '12 designs, remove Pharmly branding',
          '5 staff accounts',
          'See what people find and what’s running low',
          'One year of update history',
          'Assisted setup and priority support',
        ],
      ]
  return (
    <section id="pricing" className="wrap block">
      <div className="heading">
        <p className="eyebrow">{h ? 'सालाना प्लान' : 'Annual plans'}</p>
        <Title>{h ? 'वेबसाइट का सालाना खर्च' : 'How much does a pharmacy website cost?'}</Title>
        <p>
          {h
            ? 'पहले 7 दिन स्टैंडर्ड मुफ़्त। कार्ड की ज़रूरत नहीं।'
            : 'Try Standard free for 7 days. No card, no automatic charges.'}
        </p>
      </div>
      <div className="prices">
        {(Object.keys(plans) as Tier[]).map((tier, i) => (
          <article
            className={i === 1 ? 'price emphasis' : 'price'}
            id={tier.toLowerCase()}
            key={tier}
          >
            <div className="row">
              <Sub className="tierTitle">{h ? ['बेसिक', 'स्टैंडर्ड', 'प्रीमियम'][i] : tier}</Sub>
              {i === 1 && <span>{h ? 'ट्रायल में शामिल' : 'Free for 7 days'}</span>}
            </div>
            <p className="fit">
              {
                (h
                  ? [
                      'दवा की सूची और दुकान का पता दिखाएँ।',
                      'ग्राहकों को WhatsApp पर आपसे पूछने दें।',
                      'अपने कर्मचारियों को भी काम करने दें।',
                    ]
                  : [
                      'For sharing your medicine list and shop details.',
                      'For shops that want customer enquiries on WhatsApp.',
                      'For busy counters where staff share the work.',
                    ])[i]
              }
            </p>
            <div className="amount">
              ₹{plans[tier].price.toLocaleString('en-IN')} <small>{h ? '/वर्ष' : '/ year'}</small>
            </div>
            <b>
              {plans[tier].limit.toLocaleString('en-IN')} {h ? 'दवाओं तक' : 'medicine listings'}
            </b>
            <ul>
              {rows[i].map((text) => (
                <li key={text}>
                  <Check size={17} aria-hidden="true" />
                  {text}
                </li>
              ))}
            </ul>
            <Link className={'btn ' + (i === 1 ? '' : 'secondary')} href={'/' + lang + '/register'}>
              {h ? 'स्टैंडर्ड मुफ़्त आज़माएँ' : 'Try Standard free'}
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
