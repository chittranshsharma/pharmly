import { meta, origin, type Route } from '@/lib/web'
import { guides } from '@/lib/guides'
import Directory from './Directory'
import Link from 'next/link'

function copy(lang: string) {
  return lang === 'hi'
    ? {
        title: 'फ़ार्मेसी की वेबसाइट और स्टॉक की गाइड',
        description:
          'अपनी फ़ार्मेसी की वेबसाइट तैयार करें, Marg या Excel से स्टॉक लाएँ और काउंटर का QR कोड जाँचें। हर गाइड हिंदी या अंग्रेज़ी में छाप सकते हैं।',
      }
    : {
        title: 'Pharmacy website and stock guides',
        description:
          'Set up a pharmacy website, import stock from Marg or Excel and test your counter QR code. Print any Pharmly guide in English or Hindi.',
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
  const url = origin + '/' + lang + '/guides'
  return (
    <article className="article">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify({
            '@context': 'https://schema.org',
            '@type': 'CollectionPage',
            url,
            name: title,
            description,
            inLanguage: lang,
            mainEntity: {
              '@type': 'ItemList',
              itemListElement: guides.map((guide, index) => ({
                '@type': 'ListItem',
                position: index + 1,
                name: guide[lang].title,
                url: url + '/' + guide.slug,
              })),
            },
          }).replace(/</g, '\\u003c'),
        }}
      />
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
