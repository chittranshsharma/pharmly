import { meta, support } from '@/lib/web'
import SiteSchema from '@/components/SiteSchema'
import Callback from '@/components/Callback'
import { notFound } from 'next/navigation'
import Link from 'next/link'
type Props = { params: Promise<{ lang: string; info: string }> }
const pages = (h: boolean): Record<string, string[]> =>
  h
    ? {
        about: [
          'Pharmly के बारे में',
          'Pharmly को Sunniva AI ने भारत के मेडिकल स्टोर के लिए बनाया है। एक ही वेबसाइट पर दवाओं की सूची, लाइसेंस और फ़ार्मासिस्ट का विवरण दिखाएँ।',
          'दुकान के मालिक तय करते हैं कि कब सूची बदली जाए। ग्राहक उपलब्धता देखकर फ़ोन पर पुष्टि कर सकते हैं। Pharmly दवाएँ नहीं बेचता।',
        ],
        terms: [
          'उपयोग की शर्तें',
          'केवल अधिकृत प्रतिनिधि ही एक खाते पर एक दुकान प्रकाशित करें। सही और मान्य जानकारी रखें। फ़ोटो और संपर्क विवरण साझा करने की अनुमति लें। अपनी सामग्री का स्वामित्व आपका है। सेवा के लिए इसे सुरक्षित रखने और दिखाने की अनुमति देते हैं।',
          'सात दिन का स्टैंडर्ड ट्रायल मोबाइल सत्यापन से शुरू होता है। कार्ड ज़रूरी नहीं। सालाना भुगतान करने पर चुना हुआ प्लान शुरू होता है। अपने आप पैसे नहीं कटते। प्लान की समाप्ति पर नाम और सार्वजनिक फ़ोन दिख सकते हैं।',
          'रोगियों की जानकारी, पर्चे, चिकित्सकीय सलाह या दवा के ऑर्डर अपलोड न करें। गलत विवरण या विवाद पर प्रकाशन रोका जा सकता है। सरकारी मंज़ूरी का दावा नहीं है।',
        ],
        privacy: [
          'गोपनीयता',
          'खाते के लिए नाम, मोबाइल, पासवर्ड का हैश और वैकल्पिक ईमेल रखा जाता है। सत्र और लॉगिन के लिए आवश्यक कुकी इस्तेमाल होती हैं। प्रकाशित दुकान का पता, सार्वजनिक नंबर, लाइसेंस, फ़ार्मासिस्ट का फ़ोटो और स्टॉक स्थिति सबको दिखती है। अस्पताल मोड में दोनों कीमतें दिख सकती हैं।',
          'वेबसाइट विज़िट और प्रीमियम पर उत्पाद से मिले खोज परिणामों की गिनती होती है। खोज के शब्द नहीं रखे जाते। WhatsApp और ईमेल से सूचनाएँ और Razorpay से भुगतान हो सकते हैं। सेटिंग्स में रिमाइंडर बंद करें।',
          'सहायता अनुरोध जवाब देने के लिए रखे जाते हैं। खाते का सारांश डाउनलोड करने, सुधार या खाता हटाने के लिए सेटिंग्स खोलें। समीक्षा के बाद लागू अवधि के अनुसार रिकॉर्ड हटते हैं। लेखा रिकॉर्ड अलग रह सकते हैं।',
        ],
        refunds: [
          'रिफ़ंड और रद्द करना',
          'नवीनीकरण अपने आप नहीं होता। बिलिंग पेज पर खरीद से पहले लागू शर्तें देखें। पहले साल की वापसी अवधि दिखाई गई हो तो वह नवीनीकरण पर लागू नहीं होती।',
          'दो बार भुगतान, बैंक से कटौती या प्लान सक्रिय न होने पर सेटिंग्स में रिफ़ंड का अनुरोध करें। ऑर्डर नंबर और तारीख दें। OTP या कार्ड की जानकारी साझा न करें। स्वीकृत भुगतान मूल माध्यम में लौटते हैं।',
        ],
        delivery: [
          'डिजिटल सेवा',
          'सत्यापित भुगतान के बाद प्लान डैशबोर्ड पर दिखता है। दुकान की समीक्षा और आपकी पुष्टि के बाद प्रकाशन होता है। QR और A4 पोस्टर स्वयं डाउनलोड और प्रिंट करें।',
          'कोई भौतिक उत्पाद या दवा नहीं भेजी जाती। भुगतान कटने के बाद प्लान न दिखे तो सहायता से संपर्क करें।',
        ],
      }
    : {
        about: [
          'About Pharmly',
          'Pharmly is a website service by Sunniva AI for independent and hospital pharmacies in India. It brings a shop’s stock list, public credentials and directions together behind one counter QR.',
          'Owners choose when to publish a new list. Customers can check the date and call to confirm before travelling. Pharmly does not sell medicines.',
        ],
        terms: [
          'Terms of use',
          'Use one account per pharmacy as an authorised representative. Keep your licence and pharmacist records accurate. Obtain permission for every photo and public contact. You retain ownership and allow Pharmly to store, process and display the information you choose to publish.',
          'The Standard trial runs for seven days from mobile verification without a card. A confirmed purchase activates the selected annual plan. Renewal is manual. On expiry your name and public phone may remain visible. Check billing for the current offer before purchase.',
          'Keep patient details, prescriptions and medical advice out of the service. Do not take medicine orders, impersonate a business or publish misleading claims. Disputed or invalid profiles can be held for review. Publication is not government approval.',
        ],
        privacy: [
          'Privacy and account controls',
          'We process your name, login mobile, password hash and optional email to manage access. Necessary cookies keep you signed in. Published details include the shop address, public phone, licences, pharmacist portrait and registration, and stock availability. Hospital mode can show paired prices.',
          'The service counts storefront visits and, on Premium, aggregated product matches without storing search text. WhatsApp verification and optional WhatsApp and email reminders use configured delivery providers. Turn off reminders in Settings. Razorpay handles checkout. We keep payment references and status.',
          'We store callback details to answer requests. Use Settings to export your account summary, request corrections, raise a grievance or request closure. Closure hides the shop while we review the request. Removal follows the configured retention period. Accounting records and retired store addresses may be retained separately.',
        ],
        refunds: [
          'Refunds and cancellation',
          'Renewal is manual. To stop, let the current term expire. Check the billing screen for the first-purchase refund window before paying. That window does not apply to renewals.',
          'For a duplicate charge, failed debit, missing activation or closure, use Settings to request a refund review. Include the order reference and date. Never share your OTP or card details. Approved payments return to the original payment method. Bank processing times vary.',
        ],
        delivery: [
          'Digital delivery',
          'Your dashboard shows plan activation after payment verification. Store publication also requires an approved profile and your confirmation. Download the QR image and A4 poster for local printing.',
          'There is no physical shipment or medicine delivery. If your payment is debited and the plan does not activate, contact support with your order ID before paying again.',
        ],
      }
export async function generateMetadata({ params }: Props) {
  const { lang, info } = await params
  const all = pages(lang === 'hi')
  if (!Object.hasOwn(all, info)) notFound()
  if (info === 'about')
    return meta(
      lang,
      '/about',
      lang === 'hi' ? 'मेडिकल स्टोर के लिए Pharmly और Sunniva AI' : 'Pharmacy websites by Sunniva AI',
      lang === 'hi'
        ? 'जानें कि Sunniva AI की सेवा Pharmly से अपनी दुकान की जानकारी कैसे दिखाएँ, दवाओं की सूची कब बदलें और ग्राहकों को अपनी वेबसाइट से कैसे जोड़ें।'
        : 'Learn how Pharmly by Sunniva AI helps medical stores and hospital pharmacies share medicine availability, licence details and directions in Hindi and English.',
    )
  return meta(lang, '/' + info, all[info][0], all[info][1].slice(0, 155), false)
}
export default async function Page({ params }: Props) {
  const { lang, info } = await params,
    h = lang === 'hi',
    all = pages(h)
  if (!Object.hasOwn(all, info)) notFound()
  const [title, ...text] = all[info]
  return (
    <>
      {info === 'about' && <SiteSchema lang={lang} path="/about" />}
      <article className="article">
        <Link href={'/' + lang}>Pharmly / Sunniva AI</Link>
        <h1>{title}</h1>
        {!process.env.BILLING_TERMS_VERSION && info !== 'about' && (
          <aside className="notice">
            {h
              ? 'परीक्षण के लिए प्रारूप। वास्तविक खरीद उपलब्ध नहीं है।'
              : 'Preview terms for testing. Live purchasing is disabled.'}
          </aside>
        )}
        {text.map((p) => (
          <p key={p}>{p}</p>
        ))}
        {info === 'about' && (
          <>
            <h2>{h ? 'किसके लिए है?' : 'Who can use Pharmly?'}</h2>
            <p>
              {h
                ? 'मेडिकल स्टोर के मालिक दवाओं की सूची, लाइसेंस, फ़ार्मासिस्ट का नाम और दुकान का पता दिखा सकते हैं। अस्पताल की फ़ार्मेसी खरीद और बिक्री की कीमतें भी साथ में दिखा सकती है।'
                : 'A local chemist can show medicine availability, licences, the pharmacist’s details and directions. A hospital pharmacy can also display the purchase and selling price for each pack.'}
            </p>
            <h2>{h ? 'ग्राहकों को क्या दिखता है?' : 'What does a customer see?'}</h2>
            <p>
              {h
                ? 'मान लीजिए, किसी को ORS चाहिए। वह दुकान का QR कोड स्कैन करके ORS खोज सकता है। उसे आखिरी बार जाँच की तारीख दिखेगी। वह फ़ोन करके पूछ सकता है कि अभी ORS मिलेगा या नहीं।'
                : 'For example, someone looking for ORS can scan the shop’s QR code, type “ORS” and check the date on the list. They can then call the shop to confirm availability. The website shows stock status and keeps exact quantities private.'}
            </p>
            <p>
              <Link href={'/' + lang + '/guides/setup'}>
                {h ? 'दुकान की जानकारी डालना सीखें' : 'See how to set up a shop'}
              </Link>
            </p>
          </>
        )}
        <a href={'mailto:' + support}>{support}</a>
        <Link className="btn" href={'/' + lang + (info === 'about' ? '/store/sample' : '/contact')}>
          {info === 'about'
            ? h
              ? 'डेमो देखें'
              : 'View sample store'
            : h
              ? 'संपर्क करें'
              : 'Contact support'}
        </Link>
      </article>
      {info === 'about' && <Callback lang={lang} />}
    </>
  )
}
