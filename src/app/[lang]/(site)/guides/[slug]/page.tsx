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
  return (
    <article className={'article ' + styles.guide}>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify({
            '@context': 'https://schema.org',
            '@type': 'Article',
            headline: content.title,
            description: content.summary,
            inLanguage: lang,
            url: origin + '/' + lang + '/guides/' + guide.slug,
            publisher: { '@type': 'Organization', name: 'Sunniva AI' },
          }),
        }}
      />
      <div className={'no-print ' + styles.actions}>
        <Link href={'/' + lang + '/guides'}>
          <ArrowLeft size={17} aria-hidden /> {hi ? 'सभी गाइड' : 'All guides'}
        </Link>
        <Print hi={hi} />
      </div>
      <header>
        <span className="eyebrow">{hi ? 'Pharmly गाइड' : 'Pharmly guide'}</span>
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
        <Link href={'/' + lang + '/contact'}>{hi ? 'मदद लें' : 'Get help'}</Link>
      </div>
    </article>
  )
}
