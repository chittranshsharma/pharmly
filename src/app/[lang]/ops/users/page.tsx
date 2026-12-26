import { segment, endingSoon } from '../metrics'
import { revision } from '@/lib/admin-plan'
import { notFound } from 'next/navigation'
import Link from 'next/link'
import { ArrowLeft } from 'lucide-react'
import { Language } from '@/components/Brand'
import { requireAccount } from '@/lib/auth'
import { list } from '@/lib/db'
import { status, type Account, type Shop } from '@/lib/model'
import Directory from './Directory'
import styles from '../ops.module.css'

export const metadata = {
  title: 'Registered users',
  robots: { index: false, follow: false },
}
export default async function Users({
  params,
  searchParams,
}: {
  params: Promise<{ lang: string }>
  searchParams?: Promise<{ filter?: string }>
}) {
  const { lang } = await params
  const me = await requireAccount(lang)
  if (me.role !== 'ops') notFound()
  const [members, shops] = await Promise.all([
    list<{ profile: Account; consent: { at: number } }>('member:'),
    list<Shop>('shop:'),
  ])
  const byId = new Map(shops.map(({ value }) => [value.id, value]))
  const now = new Date().getTime()
  const rows = members
    .map(({ value: { profile, consent } }) => {
      const { id, name, mobile, role, shopId } = profile
      const shop = role === 'ops' ? undefined : byId.get(shopId)
      const base = { id, name, mobile, role, joined: consent.at }
      if (!shop) return { ...base, store: null }
      const p = shop.profile
      const state = status(shop, now)
      return {
        ...base,
        store: {
          version: revision(shop),
          segment: segment(shop, now),
          soon: endingSoon(shop, now),
          disabled: role === 'owner' ? !!shop.disabled : !!shop.staffAccess?.[id]?.disabled,
          ownerPaused: !!shop.disabled,
          name: p.name,
          district: p.district,
          address: p.address,
          phone: p.phone,
          pharmacist: p.pharmacist,
          licences: p.licences.map((l) => l.number).filter(Boolean),
          tier: shop.tier,
          until: shop.until,
          trial: shop.trial,
          expired: shop.until <= now,
          closed: shop.closed,
          slug: shop.slug,
          state: shop.closed
            ? 'closed'
            : state === 'held'
              ? 'held'
              : !shop.slug
                ? 'setup'
                : !shop.approved
                  ? 'pending'
                  : state === 'live'
                    ? 'live'
                    : 'approved',
          review: shop.slug && !shop.closed && (!shop.approved || shop.held) ? shop.id : '',
        },
      }
    })
    .sort((a, b) => b.joined - a.joined)
  const hi = lang === 'hi'
  return (
    <main className={styles.main}>
      <div className="stack">
        <header className="row">
          <Link href={'/' + lang + '/ops'}>
            <ArrowLeft size={18} /> {hi ? 'संचालन' : 'Operations'}
          </Link>
          <Language lang={lang} />
        </header>
        <h1>
          {hi ? 'पंजीकृत उपयोगकर्ता' : 'Registered users'} ({rows.length})
        </h1>
        <Directory initial={(await searchParams)?.filter} rows={rows} lang={lang} />
      </div>
    </main>
  )
}
export type UserRow = {
  id: string
  name: string
  mobile: string
  role: Account['role']
  joined: number
  store: null | {
    segment: string
    soon: boolean
    version: string
    disabled: boolean
    ownerPaused: boolean
    name: string
    district: string
    address: string
    phone: string
    pharmacist: string
    licences: string[]
    tier: string
    until: number
    trial: boolean
    expired: boolean
    closed: boolean
    slug: string
    state: string
    review: string
  }
}
