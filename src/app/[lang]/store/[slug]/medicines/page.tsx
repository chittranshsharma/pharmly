import { renderStore, storeMetadata, type StoreRoute } from '@/components/shop/StorePage'

export const dynamic = 'force-dynamic'
export const generateMetadata = (props: StoreRoute) => storeMetadata(props, 'medicines')
export default function Page(props: StoreRoute) {
  return renderStore(props, 'medicines')
}
