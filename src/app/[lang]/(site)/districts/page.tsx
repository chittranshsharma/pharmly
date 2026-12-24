import { districts, slugify } from '@/lib/districts'
import { meta, type Route } from '@/lib/web'
import Link from 'next/link'
export async function generateMetadata({ params }: Route) {
  const { lang } = await params
  return meta(
    lang,
    '/districts',
    lang === 'hi' ? 'उत्तर प्रदेश की फ़ार्मेसी डायरेक्टरी' : 'Pharmacy directory for Uttar Pradesh',
    lang === 'hi'
      ? 'अपने ज़िले में Pharmly की दुकानें खोजें।'
      : 'Browse published pharmacy websites in your district across Uttar Pradesh.',
  )
}
export default async function Page({
  params,
  searchParams,
}: Route & { searchParams: Promise<{ q?: string }> }) {
  const { lang } = await params,
    { q } = await searchParams,
    h = lang === 'hi',
    names = districts.filter((d) =>
      d.toLowerCase().includes(
        String(q || '')
          .trim()
          .toLowerCase(),
      ),
    )
  return (
    <article className="article">
      <h1>{h ? 'उत्तर प्रदेश में अपनी दुकान खोजें' : 'Find a pharmacy in Uttar Pradesh'}</h1>
      <form className="row">
        <label className="field" style={{ flexGrow: 1 }}>
          {h ? 'ज़िला (अंग्रेज़ी में)' : 'District'}
          <input type="search" placeholder="Lucknow" name="q" defaultValue={q} />
        </label>
        <button className="btn" style={{ alignSelf: 'end' }}>
          {h ? 'खोजें' : 'Search'}
        </button>
      </form>
      <div className="grid2">
        {names.map((d) => (
          <Link key={d} href={'/' + lang + '/districts/' + slugify(d)}>
            {d}
          </Link>
        ))}
      </div>
      {!names.length && (
        <Link href={'/' + lang + '/districts'}>{h ? 'सभी ज़िले देखें' : 'Show all districts'}</Link>
      )}
    </article>
  )
}
