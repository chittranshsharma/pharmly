import SiteSchema from '@/components/SiteSchema'
import Plans from '@/components/Plans'
import { meta, type Route } from '@/lib/web'
export async function generateMetadata({ params }: Route) {
  const { lang } = await params
  return meta(
    lang,
    '/pricing',
    lang === 'hi'
      ? 'मेडिकल स्टोर की वेबसाइट की सालाना कीमतें'
      : 'Pharmacy Website Pricing in India from ₹1,499',
    lang === 'hi'
      ? 'बेसिक ₹1,499, स्टैंडर्ड ₹2,999 और प्रीमियम ₹4,999 सालाना। दवाओं की संख्या और ज़रूरत के हिसाब से प्लान चुनें। स्टैंडर्ड के साथ पहले 7 दिन मुफ़्त।'
      : 'Compare Pharmly pharmacy website plans for one shop. Basic ₹1,499, Standard ₹2,999 and Premium ₹4,999 per year. Try Standard free for 7 days without a card.',
  )
}
export default async function Page({ params }: Route) {
  const { lang } = await params
  return (
    <>
      <SiteSchema lang={lang} path="/pricing" />
      <Plans lang={lang} page />
    </>
  )
}
