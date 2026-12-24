import Plans from '@/components/Plans'
import { meta, type Route } from '@/lib/web'
export async function generateMetadata({ params }: Route) {
  const { lang } = await params
  return meta(
    lang,
    '/pricing',
    lang === 'hi' ? 'सालाना कीमतें' : 'Pharmacy website pricing in India',
    lang === 'hi'
      ? 'सात दिन स्टैंडर्ड मुफ़्त।'
      : 'Compare Basic, Standard and Premium. Try Standard free for seven days.',
  )
}
export default async function Page({ params }: Route) {
  const { lang } = await params
  return (
    <>
      <h1 className="skip">{lang === 'hi' ? 'कीमतें' : 'Pricing'}</h1>
      <Plans lang={lang} />
    </>
  )
}
