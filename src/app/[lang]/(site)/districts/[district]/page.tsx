import { districts, slugify } from '@/lib/districts'
import { meta } from '@/lib/web'
import { publicStores } from '@/lib/shops'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { cache } from 'react'
export const dynamic = 'force-dynamic'
type Props = { params: Promise<{ district: string; lang: string }> }
const lookup = cache(async (district: string) => {
  const name = districts.find((d) => slugify(d) === district)
  if (!name) notFound()
  const shops = (await publicStores()).filter((s) => s.district === name)
  return { name, shops }
})
export async function generateMetadata({ params }: Props) {
  const { lang, district } = await params,
    { name, shops } = await lookup(district)
  return meta(
    lang,
    '/districts/' + district,
    lang === 'hi' ? name + ' की फ़ार्मेसी' : 'Pharmacies in ' + name,
    lang === 'hi'
      ? name + ' में उपलब्ध दुकानें देखें।'
      : 'Browse pharmacy websites and find contact information in ' + name,
    shops.length >= 3,
  )
}
export default async function Page({ params }: Props) {
  const { lang, district } = await params,
    h = lang === 'hi',
    { name, shops } = await lookup(district)
  return (
    <article className="article">
      <Link href={'/' + lang + '/districts'}>{h ? 'सभी ज़िले' : 'All districts'}</Link>
      <h1>{h ? name + ' की फ़ार्मेसी' : 'Pharmacies in ' + name}</h1>
      {shops.length ? (
        shops.map((s) => (
          <section className="panel" key={s.slug}>
            <Link href={'/' + lang + '/store/' + s.slug}>{s.name}</Link>
            <p>{s.address}</p>
          </section>
        ))
      ) : (
        <p>
          {h
            ? 'इस ज़िले की कोई दुकान अभी प्रकाशित नहीं है।'
            : 'There are no published Pharmly stores in this district yet.'}
        </p>
      )}
      <Link className="btn" href={'/' + lang + '/register'}>
        {h ? 'अपनी दुकान जोड़ें' : 'Add your pharmacy'}
      </Link>
      <Link href={'/' + lang + '/contact'}>{h ? 'मदद लें' : 'Ask for setup help'}</Link>
    </article>
  )
}
