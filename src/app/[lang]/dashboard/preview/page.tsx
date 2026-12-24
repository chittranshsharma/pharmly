import Storefront from '@/components/shop/Storefront'
import { ownerShop } from '@/lib/storeOwner'

export const metadata = { robots: { index: false, follow: false } }
export default async function Preview({
  params,
  searchParams,
}: {
  params: Promise<{ lang: string }>
  searchParams: Promise<{ view?: string }>
}) {
  const { lang } = await params
  const { view } = await searchParams
  const shop = await ownerShop(lang)
  const hi = lang === 'hi'
  return (
    <div className="stack">
      <div className="row" style={{ justifyContent: 'space-between' }}>
        <h1>{hi ? 'निजी पूर्वावलोकन' : 'Private preview'}</h1>
        <div className="row">
          <a className="btn secondary" href={'/' + lang + '/dashboard/appearance'}>
            {hi ? 'डिज़ाइन बदलें' : 'Change design'}
          </a>
          <a className="btn" href={'/' + lang + '/dashboard/store'}>
            {hi ? 'दुकान का विवरण' : 'Store details'}
          </a>
        </div>
      </div>
      <Storefront
        preview
        shop={shop}
        hi={hi}
        view={view === 'medicines' || view === 'contact' ? view : 'home'}
      />
    </div>
  )
}
