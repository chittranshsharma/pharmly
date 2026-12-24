export type Lang = 'en' | 'hi'
export type Tier = 'Basic' | 'Standard' | 'Premium'
export const plans = {
  Basic: { price: 1499, limit: 5000, layouts: 2, history: 7 },
  Standard: { price: 2999, limit: 15000, layouts: 6, history: 90 },
  Premium: { price: 4999, limit: 20000, layouts: 12, history: 365 },
}
export type Item = {
  name: string
  pack: string
  maker: string
  qty: number | null
  ptr?: number | null
  ptc?: number | null
}
export type Profile = {
  name: string
  address: string
  district: string
  phone: string
  whatsapp: string
  holder: string
  licences: { form: string; number: string; expiry: string }[]
  pharmacist: string
  registration: string
  council: string
  qualification: string
  photo: string
  logo: string
  color: string
  layout: number
  hospital: boolean
}
export type Shop = {
  disabled?: boolean
  adminVersion?: number
  accessVersion?: number
  staffAccess?: Record<string, { disabled: boolean; version: number }>
  adminHistory?: {
    actor: string
    target: string
    at: number
    action: string
    before: string
    after: string
  }[]
  id: string
  slug: string
  profile: Profile
  published: boolean
  approved: boolean
  held: boolean
  closed: boolean
  tier: Tier
  until: number
  trial: boolean
  reminders: boolean
  checked: number
  version: number
  items: Item[]
  mapping?: Record<string, string>
  history: { date: number; summary: string }[]
  low: number
  lang: Lang
}
export const blank: Profile = {
  name: '',
  address: '',
  district: '',
  phone: '',
  whatsapp: '',
  holder: '',
  licences: [{ form: '20', number: '', expiry: '' }],
  pharmacist: '',
  registration: '',
  council: '',
  qualification: '',
  photo: '',
  logo: '',
  color: '#154ce5',
  layout: 0,
  hospital: false,
}
export function newShop(id: string): Shop {
  return {
    id,
    slug: '',
    profile: structuredClone(blank),
    published: false,
    approved: false,
    held: false,
    closed: false,
    tier: 'Standard',
    until: Date.now() + 7 * 86400000,
    trial: true,
    reminders: false,
    checked: 0,
    version: 0,
    items: [],
    history: [],
    low: 5,
    lang: 'en',
  }
}
export type Account = {
  id: string
  shopId: string
  name: string
  mobile: string
  email: string
  role: 'owner' | 'staff' | 'ops'
}
export function status(s: Shop, now = Date.now()) {
  if (
    s.disabled ||
    s.closed ||
    s.held ||
    s.profile.licences.some((l) => l.expiry && Date.parse(l.expiry + 'T23:59:59+05:30') < now)
  )
    return 'held'
  if (!s.published || !s.approved || !s.slug) return 'draft'
  if (s.until <= now) return 'expired'
  return 'live'
}
