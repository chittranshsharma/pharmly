import Link from 'next/link'
import Image from 'next/image'
import {
  ArrowRight,
  ArrowUpRight,
  Check,
  FileSpreadsheet,
  Languages,
  QrCode,
  CalendarClock,
  Plus,
} from 'lucide-react'
import QR from 'qrcode'
import { origin, meta, type Route } from '@/lib/web'
import Plans from '@/components/Plans'
import Walkthrough from '@/components/Walkthrough'
import Callback from '@/components/Callback'
export async function generateMetadata({ params }: Route) {
  const { lang } = await params
  return meta(
    lang,
    '',
    lang === 'hi' ? 'मेडिकल स्टोर की वेबसाइट और QR कोड' : 'Pharmacy websites and stock updates for India',
    lang === 'hi'
      ? 'अपनी दवाओं की सूची और फ़ार्मासिस्ट की जानकारी ऑनलाइन दिखाएँ।'
      : 'Publish a bilingual pharmacy website from your stock spreadsheet. Share a QR code at your counter. Try Pharmly Standard for seven days without a card.',
  )
}
export default async function Home({ params }: Route) {
  const { lang } = await params,
    h = lang === 'hi',
    base = '/' + lang
  const sample = base + '/store/sample'
  const qr = await QR.toDataURL(origin + sample, {
    margin: 3,
    width: 350,
    errorCorrectionLevel: 'M',
    color: { dark: '#061225', light: '#f8fbff' },
  })
  const faq = h
    ? [
        [
          'क्या कार्ड की ज़रूरत है?',
          'नहीं। मोबाइल सत्यापित होते ही सात दिन का स्टैंडर्ड ट्रायल शुरू होता है। बाद में आप सालाना प्लान चुन सकते हैं।',
        ],
        [
          'क्या Marg को सीधे जोड़ना होगा?',
          'नहीं। Marg से Excel या CSV डाउनलोड करें, फिर Pharmly में अपलोड करें। यह अपने आप सिंक नहीं होता।',
        ],
        ['क्या ग्राहक दवा ऑर्डर कर सकते हैं?', 'नहीं। ग्राहक उपलब्धता देख सकते हैं और दुकान से संपर्क कर सकते हैं।'],
        ['ट्रायल के बाद क्या होगा?', 'प्लान लेने तक सार्वजनिक सूची बंद रहती है। कोई शुल्क अपने आप नहीं कटता।'],
        [
          'क्या Pharmly सरकारी सेवा है?',
          'नहीं। यह Sunniva AI की स्वतंत्र सेवा है। अपने दायित्वों के लिए स्थानीय औषधि निरीक्षक से पुष्टि करें।',
        ],
      ]
    : [
        [
          'Do I need a card to try it?',
          'No. Your seven days on Standard begin when you verify your mobile number. You can choose an annual plan later.',
        ],
        [
          'Does Pharmly connect directly to Marg?',
          'Export your stock report as Excel or CSV, then upload it to Pharmly. It’s a file transfer, so you stay in control of each update.',
        ],
        [
          'Can customers order medicines here?',
          'No. They can check the dated list and contact the pharmacy before visiting.',
        ],
        [
          'What happens when the trial ends?',
          'The public catalogue goes offline until you choose a paid plan. You won’t be charged automatically.',
        ],
        [
          'Is Pharmly a government service?',
          'No. Pharmly is independent software by Sunniva AI. Confirm your obligations with your local Drug Inspector.',
        ],
      ]
  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify({
            '@context': 'https://schema.org',
            '@type': 'SoftwareApplication',
            name: 'Pharmly',
            applicationCategory: 'BusinessApplication',
            operatingSystem: 'Web',
            publisher: { '@type': 'Organization', name: 'Sunniva AI', url: 'https://www.sunniva.info/' },
          }),
        }}
      />
      <section className="hero">
        <Link href={sample} className="shot" aria-label={h ? 'डेमो स्टोर' : 'Open the sample pharmacy'}>
          <Image src="/counter.webp" alt="" width={1536} height={1024} unoptimized priority />
          <Image className="heroQr" src={qr} alt="" width={350} height={350} unoptimized />
        </Link>
        <div className="wrap intro">
          <div className="introText">
            <div className="heroKicker">
              <span /> {h ? 'भारत के मेडिकल स्टोर के लिए' : 'Built for Indian pharmacies'}
            </div>
            <h1>
              {h ? 'आपकी फ़ार्मेसी,' : 'Your pharmacy,'}
              <br />
              <em>{h ? 'बस एक स्कैन दूर।' : 'one scan away.'}</em>
            </h1>
            <p>
              {h
                ? 'अपनी वेबसाइट पर दवाओं की उपलब्धता, लाइसेंस और फ़ार्मासिस्ट की जानकारी दिखाएँ। ग्राहक काउंटर पर QR स्कैन कर सकते हैं।'
                : 'Turn your stock file into a pharmacy website. Customers can scan a QR code to check medicines, see your credentials and find your shop.'}
            </p>
            <div className="heroActions">
              <Link className="btn" href={base + '/register'}>
                {h ? '7 दिन मुफ़्त शुरू करें' : 'Start 7-day free trial'}
                <ArrowRight size={19} />
              </Link>
              <Link className="btn demoBtn" href={sample}>
                {h ? 'डेमो स्टोर देखें' : 'View demo store'}
                <ArrowUpRight size={19} />
              </Link>
            </div>
            <div className="trialInfo">
              <Check size={16} />
              {h ? 'कार्ड नहीं चाहिए' : 'No card required'}
              <i />
              <Check size={16} />
              {h ? 'स्टैंडर्ड प्लान शामिल' : 'All Standard features'}
            </div>
          </div>
        </div>
      </section>
      <section className="benefits" id="features">
        <div className="wrap">
          {[FileSpreadsheet, Languages, QrCode, CalendarClock].map((Icon, i) => (
            <div key={i}>
              <Icon size={28} strokeWidth={1.7} />
              <div>
                <strong>
                  {
                    (h
                      ? ['आसान अपलोड', 'दो भाषाएँ', 'काउंटर QR', 'स्टॉक रिमाइंडर']
                      : [
                          'Easy stock import',
                          'Bilingual website',
                          'Counter QR code',
                          'Weekly reminders',
                        ])[i]
                  }
                </strong>
                <p>
                  {
                    (h
                      ? ['Marg, Excel और CSV', 'हिंदी और अंग्रेज़ी', 'डाउनलोड करें और छापें', 'WhatsApp पर']
                      : ['Marg, Excel & CSV', 'English & Hindi', 'Download and print', 'On WhatsApp'])[i]
                  }
                </p>
              </div>
            </div>
          ))}
        </div>
      </section>
      <Walkthrough lang={lang} />
      <Plans lang={lang} />
      <section className="faqs">
        <div className="wrap block split">
          <div>
            <p className="eyebrow">{h ? 'सहायता' : 'Before you start'}</p>
            <h2>{h ? 'सामान्य सवाल' : 'Common questions'}</h2>
            <Link href={base + '/guides'}>
              {h ? 'गाइड पढ़ें' : 'Explore setup guides'} <ArrowUpRight size={18} />
            </Link>
          </div>
          <div>
            {faq.map(([q, a]) => (
              <details key={q}>
                <summary>
                  {q}
                  <Plus size={19} />
                </summary>
                <p>{a}</p>
              </details>
            ))}
          </div>
        </div>
      </section>
      <Callback lang={lang} />
    </>
  )
}
