import SiteSchema from '@/components/SiteSchema'
import Callback from '@/components/Callback'
import { meta, type Route } from '@/lib/web'
import { local } from '@/lib/db'
type Props = Route & { searchParams: Promise<{ result?: string }> }
export async function generateMetadata({ params, searchParams }: Props) {
  const { lang } = await params
  return meta(
    lang,
    '/contact',
    lang === 'hi' ? 'मेडिकल स्टोर की वेबसाइट के लिए संपर्क करें' : 'Pharmacy website enquiries and support',
    lang === 'hi'
      ? 'अपने मेडिकल स्टोर की वेबसाइट बनाने, प्लान चुनने या दवाओं की सूची डालने में मदद लें। Pharmly से फ़ोन या WhatsApp पर बात करें या अपना नंबर दें।'
      : 'Call or WhatsApp Pharmly for help with your pharmacy website, medicine list, annual plans or billing. Leave your mobile number to request a callback.',
    (await searchParams).result === undefined,
  )
}
export default async function Page({ params, searchParams }: Props) {
  const { lang } = await params,
    { result } = await searchParams,
    h = lang === 'hi'
  return (
    <>
      <SiteSchema lang={lang} path="/contact" />
      {result && (
        <p className={'wrap ' + (result === 'ok' ? 'notice' : 'error')} role="status">
          {result === 'ok'
            ? local
              ? h
                ? 'टेस्ट अनुरोध सहेजा।'
                : 'Test request saved locally. No call was made.'
              : h
                ? 'अनुरोध प्राप्त हुआ।'
                : 'Your request has been recorded.'
            : h
              ? 'विवरण जाँचें या थोड़ी देर बाद प्रयास करें।'
              : 'Check your details or wait before submitting another request.'}
        </p>
      )}
      <Callback lang={lang} page />
    </>
  )
}
