import Callback from '@/components/Callback'
import { meta, type Route } from '@/lib/web'
import { local } from '@/lib/db'
export async function generateMetadata({ params }: Route) {
  const { lang } = await params
  return meta(
    lang,
    '/contact',
    lang === 'hi' ? 'सहायता' : 'Contact Pharmly support',
    lang === 'hi'
      ? 'सहायता के लिए कॉल माँगें।'
      : 'Request help with a pharmacy website, billing or stock files.',
  )
}
export default async function Page({
  params,
  searchParams,
}: Route & { searchParams: Promise<{ result?: string }> }) {
  const { lang } = await params,
    { result } = await searchParams,
    h = lang === 'hi'
  return (
    <>
      <h1 className="wrap" style={{ paddingTop: 50 }}>
        {h ? 'सहायता' : 'Support'}
      </h1>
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
      <Callback lang={lang} />
    </>
  )
}
