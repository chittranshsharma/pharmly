import { districts, slugify } from '@/lib/districts'
import { meta, type Route } from '@/lib/web'
import Link from 'next/link'
import { listings } from './listings'
export const dynamic = 'force-dynamic'
type Props = Route & { searchParams: Promise<{ q?: string | string[] }> }
export async function generateMetadata({ params, searchParams }: Props) {
  const { lang } = await params
  const { q } = await searchParams
  return meta(
    lang,
    '/districts',
    lang === 'hi' ? 'उत्तर प्रदेश की फ़ार्मेसी डायरेक्टरी' : 'Pharmacy directory for Uttar Pradesh',
    lang === 'hi'
      ? 'उत्तर प्रदेश में अपने ज़िले की फ़ार्मेसी खोजें। दवा की उपलब्धता और दुकान का पता देखें। जाने से पहले फ़ोन पर स्टॉक की पुष्टि करें।'
      : 'Find pharmacies by district in Uttar Pradesh. Check medicine availability, see addresses and call the pharmacy to confirm stock before visiting.',
    q === undefined && (await listings()).size > 0,
  )
}
export default async function Page({ params, searchParams }: Props) {
  const { lang } = await params
  const { q } = await searchParams
  const h = lang === 'hi'
  const directory = await listings()
  const query = String(q || '').trim()
  const names = districts.filter(
    (d) => directory.has(d) && d.toLowerCase().includes(query.toLowerCase()),
  )
  return (
    <article className="article">
      <h1>{h ? 'उत्तर प्रदेश में फ़ार्मेसी खोजें' : 'Find a pharmacy in Uttar Pradesh'}</h1>
      {directory.size > 0 ? (
        <>
          <p>
            {h
              ? 'यहाँ केवल Pharmly पर प्रकाशित दुकानें दिखती हैं। जाने से पहले फ़ोन पर स्टॉक की पुष्टि कर लें।'
              : 'Only pharmacies with a published Pharmly website appear here. Call the pharmacy to confirm stock before visiting.'}
          </p>
          <form className="row" role="search">
            <label className="field" style={{ flexGrow: 1 }}>
              {h ? 'ज़िला (अंग्रेज़ी में)' : 'District'}
              <input type="search" placeholder="Lucknow" name="q" defaultValue={query} />
            </label>
            <button className="btn" style={{ alignSelf: 'end' }}>
              {h ? 'खोजें' : 'Search'}
            </button>
          </form>
          <div className="grid2">
            {names.map((d) => (
              <Link key={d} prefetch={false} href={'/' + lang + '/districts/' + slugify(d)}>
                {d} ({directory.get(d)?.length})
              </Link>
            ))}
          </div>
          {!names.length && (
            <p>{h ? 'इस खोज से कोई ज़िला नहीं मिला।' : 'No listed districts match your search.'}</p>
          )}
          {q !== undefined && (
            <Link href={'/' + lang + '/districts'}>{h ? 'सभी ज़िले देखें' : 'Show all districts'}</Link>
          )}
        </>
      ) : (
        <>
          <p>
            {h
              ? 'अभी इस सूची में कोई दुकान प्रकाशित नहीं है। डेमो में देखें कि दवा कैसे खोजें।'
              : 'No pharmacies are listed here yet. Try the sample store to see how medicine search works.'}
          </p>
          <Link href={'/' + lang + '/store/sample'}>
            {h ? 'डेमो देखें' : 'Try the sample pharmacy'}
          </Link>
        </>
      )}
      <Link className="btn" href={'/' + lang + '/register'}>
        {h ? 'अपनी दुकान जोड़ें' : 'Add your pharmacy'}
      </Link>
    </article>
  )
}
