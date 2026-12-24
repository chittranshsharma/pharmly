import Link from 'next/link'
import Image from 'next/image'
import {
  ArrowRight,
  ArrowUpRight,
  Check,
  MapPin,
  Search,
  Store,
  Languages,
  QrCode,
  BadgeIndianRupee,
  Plus,
} from 'lucide-react'
import QR from 'qrcode'
import SiteSchema from '@/components/SiteSchema'
import { plans } from '@/lib/model'
import { origin, meta, type Route } from '@/lib/web'
import Plans from '@/components/Plans'
import Walkthrough from '@/components/Walkthrough'
import Callback from '@/components/Callback'
const photoSizes =
  '(max-width: 520px) 90vw, (max-width: 760px) 470px, (max-width: 1440px) 48vw, 680px'
const avifPhotos =
  '/indian-pharmacy-480.avif 480w, /indian-pharmacy-800.avif 800w, /indian-pharmacy-1280.avif 1280w'
export async function generateMetadata({ params }: Route) {
  const { lang } = await params
  return meta(
    lang,
    '',
    lang === 'hi'
      ? 'मेडिकल स्टोर की वेबसाइट और दवा की सूची | यूपी'
      : 'Pharmacy Website Builder for Uttar Pradesh',
    lang === 'hi'
      ? 'अपने मेडिकल स्टोर की वेबसाइट हिंदी और अंग्रेज़ी में बनाएँ। दवाओं की सूची, दुकान का पता और फ़ोन नंबर दिखाएँ। QR कोड पाएँ। 7 दिन मुफ़्त आज़माएँ।'
      : 'Make a pharmacy website in Hindi and English. Share medicine availability, licences and directions with one QR code. Try Standard for 7 days. No card needed.',
  )
}
export default async function Home({ params }: Route) {
  const { lang } = await params,
    h = lang === 'hi',
    base = '/' + lang
  const sample = base + '/store/sample'
  const target = origin + sample
  const margin = 4
  // Give every QR square two whole CSS pixels, including when the public URL changes.
  const qrSize = (QR.create(target).modules.size + 2 * margin) * 2
  const qr = await QR.toDataURL(target, {
    margin,
    scale: 8,
    color: { dark: '#061225', light: '#f8fbff' },
  })
  const price = '₹' + plans.Basic.price.toLocaleString('en-IN')
  const features = [
    {
      Icon: Search,
      title: h ? 'दवा खोजें' : 'Medicine search',
      text: h ? 'नाम लिखकर देखें कि दवा है या नहीं।' : 'Customers type a name to check your list.',
      href: sample + '/medicines',
    },
    {
      Icon: MapPin,
      title: h ? 'दुकान तक पहुँचें' : 'Shop location',
      text: h ? 'पता, रास्ता और फ़ोन नंबर एक जगह।' : 'Share your address, map and phone number.',
      href: base + '/guides/maps-directions',
    },
    {
      Icon: Languages,
      title: h ? 'हिंदी और अंग्रेज़ी' : 'Hindi & English',
      text: h ? 'एक बटन से भाषा बदलें।' : 'Switch languages with a single tap.',
      href: (h ? '/en' : '/hi') + '/store/sample',
    },
    {
      Icon: QrCode,
      title: h ? 'एक ही QR कोड' : 'One QR code',
      text: h ? 'सूची बदलने पर भी वही कोड चलेगा।' : 'Print it once. Change your list anytime.',
      href: base + '/guides/counter-qr',
    },
  ]
  const faq = h
    ? [
        [
          'वेबसाइट बनाने के लिए क्या चाहिए?',
          'मोबाइल नंबर, दुकान का पता, दवा का लाइसेंस और फ़ार्मासिस्ट की जानकारी व फ़ोटो तैयार रखें। जानकारी भरें और अपनी वेबसाइट देखें। जाँच पूरी होने के बाद आप तय करेंगे कि वेबसाइट कब खोलनी है।',
        ],
        [
          'मेरे पास Excel फ़ाइल नहीं है। क्या करूँ?',
          'स्टॉक में “दवा जोड़ें” दबाएँ और दवा का नाम लिखें। एक बार में एक दवा भी डाल सकते हैं। मात्रा खाली छोड़ने पर ग्राहक को “पुष्टि करें” दिखेगा।',
        ],
        [
          'क्या कार्ड की ज़रूरत है?',
          'नहीं। मोबाइल सत्यापित होते ही सात दिन का स्टैंडर्ड ट्रायल शुरू होता है। बाद में आप सालाना प्लान चुन सकते हैं।',
        ],
        [
          'क्या Marg को सीधे जोड़ना होगा?',
          'नहीं। Marg से Excel या CSV डाउनलोड करें, फिर Pharmly में अपलोड करें। यह अपने आप सिंक नहीं होता।',
        ],
        [
          'क्या दवा बिकते ही सूची बदल जाएगी?',
          'नहीं। स्टॉक बदलने पर आप सूची अपडेट करें। ग्राहक पिछली जाँच की तारीख देख सकते हैं और दुकान पर फ़ोन करके पूछ सकते हैं।',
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
          'What do I need to create my pharmacy website?',
          'Keep your mobile number, shop address, drug licence, pharmacist’s registration and photo ready. Enter the details on your phone and preview the website. After review, you decide when to publish it.',
        ],
        [
          'Can I start without an Excel file?',
          'Yes. Open Stock, choose “Add medicine” and type the name. You can add more later. Only the name is required. If you leave the quantity blank, customers see “Call to confirm”.',
        ],
        [
          'Do I need a card to try it?',
          'No. Your seven days on Standard begin when you verify your mobile number. You can choose an annual plan later.',
        ],
        [
          'Does Pharmly connect directly to Marg?',
          'Export your stock report as Excel or CSV, then upload it to Pharmly. It’s a file transfer, so you stay in control of each update.',
        ],
        [
          'Does my list update after every sale?',
          'No. Your website shows the last list you saved and the date you checked it. Update the list when stock changes. Customers can call your shop to confirm.',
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
      <link
        rel="preload"
        as="image"
        type="image/avif"
        imageSrcSet={avifPhotos}
        imageSizes={photoSizes}
        fetchPriority="high"
      />
      <SiteSchema lang={lang} />
      <section className="hero">
        <div className="wrap intro">
          <div className="introText">
            <Link className="heroPrice" href={base + '/pricing'}>
              <BadgeIndianRupee size={18} aria-hidden="true" />
              {h ? 'सालाना प्लान ' + price + ' से' : 'Plans from ' + price + ' a year'}
              <ArrowUpRight size={15} aria-hidden="true" />
            </Link>
            <h1>
              {h ? 'आपकी दुकान,' : 'Your pharmacy,'}
              <br />
              <span>
                {h ? 'अब ऑनलाइन।' : 'now online.'}
                <svg viewBox="0 0 330 22" preserveAspectRatio="none" aria-hidden="true">
                  <path
                    d="M2 17 Q110 -7 315 7 Q344 11 314 15 Q155 4 4 21 Q-2 22 2 17Z"
                    fill="currentColor"
                  />
                </svg>
              </span>
            </h1>
            <p>
              {h
                ? 'अपने मेडिकल स्टोर की वेबसाइट बनाएँ। ग्राहक घर से ही देख सकेंगे कि कौन सी दवा मिलती है, दुकान कहाँ है और आपको फ़ोन कैसे करें।'
                : 'Create a pharmacy website in Hindi and English. Customers can check your medicine list, find your shop and call before they visit.'}
            </p>
            <div className="heroActions">
              <Link className="btn firstTry" href={base + '/register'}>
                {h ? '7 दिन मुफ़्त आज़माएँ' : 'Try free for 7 days'} <ArrowRight size={19} />
              </Link>
              <Link className="btn demoBtn" href={sample}>
                <Store size={19} /> {h ? 'दुकान देखें' : 'See a sample'}
              </Link>
            </div>
            <div className="trialInfo">
              <Check size={17} />
              {h ? 'कार्ड नहीं चाहिए' : 'No card needed'}
              <Check size={17} />
              {h ? 'अपने आप पैसे नहीं कटेंगे' : 'No automatic charges'}
            </div>
          </div>
          <Link
            href={sample}
            className="shot"
            aria-label={h ? 'नमूना दुकान की वेबसाइट देखें' : 'Open the sample pharmacy website'}
          >
            <picture>
              <source type="image/avif" srcSet={avifPhotos} sizes={photoSizes} />
              <source
                type="image/webp"
                srcSet="/indian-pharmacy-480.webp 480w, /indian-pharmacy-800.webp 800w, /indian-pharmacy-1280.webp 1280w"
                sizes={photoSizes}
              />
              <Image
                src="/indian-pharmacy-800.webp"
                alt={
                  h
                    ? 'शाम के समय हरे छज्जे वाली दवा की दुकान और काउंटर पर फ़ार्मासिस्ट'
                    : 'Illustration of a neighbourhood pharmacy with a striped awning and a pharmacist at the counter'
                }
                width={1402}
                height={1122}
                fetchPriority="high"
                loading="eager"
                unoptimized
              />
            </picture>
            <span className="sampleSign">
              <Image src={qr} alt="" width={qrSize} height={qrSize} unoptimized loading="eager" />
              <span>
                {h ? 'नमूना दुकान' : 'Sample shop'}{' '}
                <small>
                  {h ? 'यहाँ खोलें' : 'Tap to view'} <ArrowUpRight size={15} />
                </small>
              </span>
            </span>
          </Link>
        </div>
      </section>
      <section
        className="benefits"
        id="features"
        aria-label={h ? 'वेबसाइट की सुविधाएँ' : 'Website features'}
      >
        <div className="wrap">
          {features.map(({ Icon, title, text, href }) => (
            <Link href={href} key={title}>
              <span>
                <Icon size={25} strokeWidth={1.85} />
              </span>
              <div>
                <strong>{title}</strong>
                <p>{text}</p>
              </div>
            </Link>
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
              {h ? 'गाइड पढ़ें' : 'See all help guides'} <ArrowUpRight size={18} />
            </Link>
            <Link href={base + '/fsda'}>
              {h ? 'यूपी में वेबसाइट के नियम कैसे जाँचें' : 'Check the UP pharmacy website guidance'}{' '}
              <ArrowUpRight size={18} />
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
