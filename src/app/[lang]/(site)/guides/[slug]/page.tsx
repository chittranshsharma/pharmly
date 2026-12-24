import { notFound } from 'next/navigation'
import Link from 'next/link'
import { ArrowLeft, Download } from 'lucide-react'
import { guides } from '@/lib/guides'
import { meta, origin } from '@/lib/web'
import Print from '../Print'
import styles from '../guides.module.css'
type GuideRoute = { params: Promise<{ lang: string; slug: string }> }
async function details(params: GuideRoute['params']) {
  const { lang, slug } = await params
  const guide = guides.find((item) => item.slug === slug)
  if (!guide) notFound()
  const hi = lang === 'hi'
  return { guide, hi, lang, content: hi ? guide.hi : guide.en }
}
export async function generateMetadata({ params }: GuideRoute) {
  const { guide, content, lang } = await details(params)
  return meta(lang, '/guides/' + guide.slug, content.title, content.summary)
}
export default async function Page({ params }: GuideRoute) {
  const { guide, content, lang, hi } = await details(params)
  const base = '/' + lang + '/guides'
  const url = origin + base + '/' + guide.slug
  const allGuides = hi ? 'सभी गाइड' : 'All guides'
  const related = guides.filter((item) => guide.related.includes(item.slug))
  return (
    <article className={'article ' + styles.guide}>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify({
            '@context': 'https://schema.org',
            '@graph': [
              {
                '@type': 'Article',
                headline: content.title,
                description: content.summary,
                inLanguage: lang,
                url,
                isPartOf: { '@type': 'CollectionPage', url: origin + base },
                publisher: {
                  '@type': 'Organization',
                  name: 'Sunniva AI',
                  url: origin + '/' + lang + '/about',
                },
              },
              {
                '@type': 'BreadcrumbList',
                itemListElement: [
                  { '@type': 'ListItem', position: 1, name: allGuides, item: origin + base },
                  { '@type': 'ListItem', position: 2, name: content.title, item: url },
                ],
              },
            ],
          }).replace(/</g, '\\u003c'),
        }}
      />
      <div className={'no-print ' + styles.actions}>
        <Link href={base}>
          <ArrowLeft size={17} aria-hidden /> {allGuides}
        </Link>
        <Print hi={hi} />
      </div>
      <header>
        <span className="eyebrow">
          {!hi && 'Pharmly guide by '}
          <Link href={'/' + lang + '/about'}>Sunniva AI</Link>
          {hi && ' की Pharmly गाइड'}
        </span>
        <h1>{content.title}</h1>
        <p>{content.summary}</p>
      </header>
      {guide.sample && (
        <a className="no-print" href="/sample.csv" download>
          <Download size={17} aria-hidden />{' '}
          {hi ? 'काल्पनिक उदाहरण वाली CSV डाउनलोड करें' : 'Download a fictional stock list (CSV)'}
        </a>
      )}
      <ol className={styles.steps}>
        {content.steps.map(([title, body]) => (
          <li key={title}>
            <h2>{title}</h2>
            <p>{body}</p>
          </li>
        ))}
      </ol>
      <aside className={styles.note}>
        <strong>{hi ? 'अंतिम जाँच' : 'Final check'}</strong>
        <p>{content.check}</p>
      </aside>
      <div className="row no-print">
        <Link className="btn" href={'/' + lang + guide.path}>
          {content.action}
        </Link>
        <Link href={'/' + lang + '/contact'}>{hi ? 'Pharmly से मदद लें' : 'Contact Pharmly'}</Link>
      </div>
      <nav className={'no-print ' + styles.related} aria-labelledby="related-guides">
        <h2 id="related-guides">{hi ? 'संबंधित गाइड' : 'Related guides'}</h2>
        {related.map((item) => (
          <Link key={item.slug} href={base + '/' + item.slug}>
            {hi ? item.hi.title : item.en.title}
          </Link>
        ))}
      </nav>
    </article>
  )
}
