import { meta, type Route } from '@/lib/web'
import { guides } from '@/lib/guides'
import Directory from './Directory'
import Link from 'next/link'

function copy(lang: string) {
  return lang === 'hi'
    ? {
        title: 'फ़ार्मेसी की गाइड',
        description:
          'दुकान शुरू करने, स्टॉक मिलाने और काउंटर पर QR कोड जाँचने की चरणबद्ध गाइड। हर गाइड हिंदी और अंग्रेज़ी में छाप सकते हैं।',
      }
    : {
        title: 'Pharmacy guides',
        description:
          'Set up your shop, reconcile stock and test your counter QR code. Print any guide in English or Hindi.',
      }
}
export async function generateMetadata({ params }: Route) {
  const { lang } = await params
  const { title, description } = copy(lang)
  return meta(lang, '/guides', title, description)
}
export default async function Page({ params }: Route) {
  const lang = (await params).lang === 'hi' ? 'hi' : 'en'
  const hi = lang === 'hi'
  const { title, description } = copy(lang)
  return (
    <article className="article">
      <header>
        <span className="eyebrow">{hi ? 'Pharmly सहायता' : 'Pharmly help'}</span>
        <h1>{title}</h1>
        <p>{description}</p>
      </header>
      <Directory
        lang={lang}
        entries={guides.map((guide) => ({
          slug: guide.slug,
          title: guide[lang].title,
          summary: guide[lang].summary,
          keywords: [guide.en, guide.hi]
            .flatMap((copy) => [copy.title, copy.summary, ...copy.steps.map((step) => step[0])])
            .join(' ')
            .toLowerCase(),
        }))}
      />
      <p>
        {hi ? 'उत्तर प्रदेश की जानकारी के लिए ' : 'For Uttar Pradesh, read '}
        <Link href={'/' + lang + '/fsda'}>
          {hi ? 'एफएसडीए स्रोत और सत्यापन की स्थिति देखें।' : 'the UP FSDA source and verification note.'}
        </Link>
      </p>
      <p>
        {hi ? 'और मदद चाहिए?' : 'Still need help?'}{' '}
        <Link href={'/' + lang + '/contact'}>{hi ? 'सहायता लें' : 'Contact support'}</Link>
      </p>
    </article>
  )
}
