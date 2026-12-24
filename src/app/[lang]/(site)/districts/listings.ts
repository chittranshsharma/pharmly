import { cache } from 'react'
import { publicStores } from '@/lib/shops'
import { districts } from '@/lib/districts'
import { validSlug } from '@/lib/store'

export const minimumDistrictListings = 3

// Share one publication check across metadata and content for this request only.
export const listings = cache(async () => {
  const stores = await publicStores()
  const grouped = new Map<string, typeof stores>()
  for (const store of stores) {
    if (!districts.includes(store.district) || store.slug === 'sample' || !validSlug(store.slug))
      continue
    const group = grouped.get(store.district) ?? []
    group.push(store)
    grouped.set(store.district, group)
  }
  return grouped
})
