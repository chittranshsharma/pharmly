import { plans, status, type Item, type Shop, type Tier } from './model'

export type Listing = Pick<Item, 'name' | 'maker' | 'pack'> & {
  availability: 'in' | 'out' | 'unknown'
  prices?: [number, number]
}
export function publicItem(item: Item, hospital: boolean): Listing {
  const { name, maker, pack, qty, ptr, ptc } = item
  const row: Listing = {
    name,
    maker,
    pack,
    availability: qty === 0 ? 'out' : qty !== null && qty > 0 ? 'in' : 'unknown',
  }
  if (
    hospital === true &&
    ptr != null &&
    ptc != null &&
    Number.isSafeInteger(ptr) &&
    Number.isSafeInteger(ptc) &&
    ptr >= 0 &&
    ptc >= 0
  )
    row.prices = [ptr, ptc]
  return row
}
export const searchLimit = 80
export function matches(item: Listing, query: string) {
  if (query.length > searchLimit) return false
  const text = (item.name + ' ' + item.pack + ' ' + item.maker).toLowerCase()
  return query
    .toLowerCase()
    .trim()
    .split(/\s+/)
    .every((word) => text.includes(word))
}
export function late(checked: number, now = Date.now()) {
  return checked > 0 && now - checked >= 14 * 86400000
}
export function publicState(shop: Shop | null, now = Date.now()) {
  const state = shop && status(shop, now)
  return state === 'live' || state === 'expired' ? state : 'hidden'
}
export function eligibleLayout(tier: Tier, id: number) {
  return Number.isInteger(id) && id >= 0 && id < plans[tier].layouts ? id : 0
}
export const defaultColor = '#154ce5'
export const isColor = (color: string) => /^#[0-9a-f]{6}$/i.test(color)
export function appearance(shop: Shop, layout: string, color: string) {
  const id = Number(layout)
  if (
    shop.closed ||
    !/^([0-9]|1[01])$/.test(layout) ||
    eligibleLayout(shop.tier, id) !== id ||
    (shop.tier !== 'Basic' && !isColor(color))
  )
    return null
  return {
    ...shop,
    profile: {
      ...shop.profile,
      layout: id,
      color: shop.tier === 'Basic' ? shop.profile.color : color,
    },
  }
}
// Choose black or white against the actual sRGB background.
export function foreground(hex: string) {
  const channel = (offset: number) => {
    const c = Number.parseInt(hex.slice(offset, offset + 2), 16) / 255
    return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4
  }
  return 0.2126 * channel(1) + 0.7152 * channel(3) + 0.0722 * channel(5) > 0.179 ? '#000000' : '#ffffff'
}
export const themes = [
  ['Counter', 'काउंटर', 'Search first, with a simple list', 'सबसे पहले खोज और सरल सूची'],
  ['Directory', 'निर्देशिका', 'Address and contacts first', 'पहले पता और संपर्क'],
  ['Register', 'रजिस्टर', 'Pharmacist and licence details first', 'पहले फ़ार्मासिस्ट और लाइसेंस'],
  ['Price list', 'मूल्य सूची', 'Compact rows for longer lists', 'लंबी सूची के लिए छोटी पंक्तियाँ'],
  ['Showcase', 'प्रदर्शनी', 'Large, spaced product cards', 'बड़े कार्ड में दवा का विवरण'],
  ['Side by side', 'साथ-साथ', 'Shop details beside the catalogue', 'सूची के बगल में दुकान का विवरण'],
  ['Masthead', 'शीर्षक', 'Centred identity and wide search', 'बीच में नाम और चौड़ा खोज बॉक्स'],
  ['Notebook', 'नोटबुक', 'Numbered lines with alternating bands', 'क्रम संख्या और धारीदार पंक्तियाँ'],
  ['Gallery', 'गैलरी', 'Two-column product grid', 'दो कॉलम में दवाएँ'],
  ['Information desk', 'सूचना केंद्र', 'Contact and credentials in columns', 'संपर्क और लाइसेंस साथ-साथ'],
  ['Spotlight', 'मुख्य खोज', 'Search on a coloured panel', 'रंगीन पैनल में खोज'],
  ['Index', 'अनुक्रमणिका', 'Alphabetical groups with initials', 'अक्षर के अनुसार समूह'],
] as const
export const validSlug = (v: string) => /^[a-z0-9][a-z0-9-]{2,39}$/.test(v)
export const storePath = (lang: string, slug: string) =>
  '/' + lang + '/store/' + encodeURIComponent(slug)
