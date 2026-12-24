import { slugify } from '@/lib/districts'
import type { CSSProperties } from 'react'
import Image from 'next/image'
import {
  ChevronRight,
  House,
  MapPin,
  MessageCircle,
  Navigation,
  Phone,
  Pill,
  UserRound,
} from 'lucide-react'
import {
  defaultColor,
  eligibleLayout,
  foreground,
  isColor,
  late,
  publicItem,
  storePath,
} from '@/lib/store'
import type { Shop, Profile } from '@/lib/model'
import Search from './Search'
import { Visit } from './Activity'
import styles from './store.module.css'

export type View = 'home' | 'medicines' | 'contact'
type Props = { shop: Shop; hi: boolean; view: View; preview?: boolean }
const date = (value: number, hi: boolean) =>
  new Intl.DateTimeFormat(hi ? 'hi-IN' : 'en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    timeZone: 'Asia/Kolkata',
  }).format(value)

function ContactLinks({ p, hi, disabled }: { p: Profile; hi: boolean; disabled: boolean }) {
  const call = (
    <>
      <Phone size={20} aria-hidden="true" />
      {hi ? 'फ़ोन करें' : 'Call shop'}
    </>
  )
  const directions = (
    <>
      <Navigation size={20} aria-hidden="true" />
      {hi ? 'रास्ता देखें' : 'Directions'}
    </>
  )
  return (
    <div className={styles.actions}>
      {disabled || !p.phone ? (
        <span aria-disabled="true">{call}</span>
      ) : (
        <a href={'tel:+91' + p.phone}>{call}</a>
      )}
      {disabled || !p.address ? (
        <span aria-disabled="true">{directions}</span>
      ) : (
        <a
          href={
            'https://www.google.com/maps/dir/?api=1&destination=' +
            encodeURIComponent(p.address + ', ' + p.district + ', Uttar Pradesh, India')
          }
          rel="noreferrer"
          target="_blank"
        >
          {directions}
        </a>
      )}
      {!disabled && p.whatsapp && (
        <a href={'https://wa.me/91' + p.whatsapp} target="_blank" rel="noreferrer">
          <MessageCircle size={20} aria-hidden="true" />
          WhatsApp
        </a>
      )}
    </div>
  )
}
function Credentials({ p, hi, opened }: { p: Profile; hi: boolean; opened: boolean }) {
  return (
    <details key={String(opened)} className={styles.credentials} open={opened}>
      <summary>
        <span>
          {hi ? 'फ़ार्मासिस्ट और लाइसेंस' : 'Pharmacist & licences'}
          {!opened && p.pharmacist && (
            <small>
              {p.pharmacist} · {p.registration}
            </small>
          )}
        </span>
        <ChevronRight aria-hidden="true" />
      </summary>
      <div className={styles.credentialsBody}>
        <div className={styles.person}>
          {p.photo?.startsWith('data:image/webp;base64,') ? (
            <Image unoptimized width={68} height={74} src={p.photo} alt={p.pharmacist} />
          ) : (
            <UserRound size={36} aria-hidden="true" />
          )}
          <div>
            <strong>{p.pharmacist || '—'}</strong>
            {p.qualification && <span>{p.qualification}</span>}
            <span>{p.council}</span>
            <span>
              {hi ? 'पंजीकरण' : 'Registration'} · {p.registration || '—'}
            </span>
          </div>
        </div>
        <p>
          {hi ? 'लाइसेंस धारक' : 'Licence holder'}
          <br />
          <strong>{p.holder || '—'}</strong>
        </p>
        {p.licences.map((licence, i) => (
          <div key={i}>
            <strong>
              {hi ? 'फ़ॉर्म' : 'Form'} {licence.form} · {licence.number || '—'}
            </strong>
            {Number.isFinite(Date.parse(licence.expiry)) && (
              <span>
                {hi ? 'समाप्ति तिथि' : 'Expiry'} · {date(Date.parse(licence.expiry), hi)}
              </span>
            )}
          </div>
        ))}
      </div>
    </details>
  )
}

export default function Storefront({ shop, hi, view, preview = false }: Props) {
  const { tier, slug } = shop
  const p = tier === 'Basic' ? { ...shop.profile, whatsapp: '' } : shop.profile
  const lang = hi ? 'hi' : 'en'
  const demo = slug === 'sample'
  const disabled = preview || demo
  const path = storePath(lang, slug)
  const layout = eligibleLayout(tier, p.layout)
  const color = tier !== 'Basic' && isColor(p.color) ? p.color : defaultColor
  const ink = foreground(color)
  const css = {
    '--accent': color,
    '--onAccent': ink,
    '--link': ink === '#ffffff' ? color : '#0a2140',
  } as CSSProperties
  const links = [
    ['home', House, hi ? 'मुख्य' : 'Home'],
    ['medicines', Pill, hi ? 'दवाएँ' : 'Medicines'],
    ['contact', Phone, hi ? 'संपर्क' : 'Contact'],
  ] as const
  function href(to: View, l = lang) {
    if (preview) return '/' + l + '/dashboard/preview?view=' + to
    return storePath(l, slug) + (to === 'home' ? '' : '/' + to)
  }
  const home = view === 'home'
  const contact = view === 'contact'
  const openDetails = contact || (home && [2, 5, 9].includes(layout))
  const count = home ? 5 : 20
  const items = shop.items
  const first = (preview || items.length <= 40 || layout === 11 ? items : items.slice(0, count)).map(
    (row) => publicItem(row, p.hospital),
  )
  const location = (
    <section key="address" className={styles.location}>
      <h2>{hi ? 'पता और संपर्क' : 'Find the shop'}</h2>
      <address>{p.address || '—'}</address>
      {p.phone && <strong>+91 {p.phone}</strong>}
      {(contact || openDetails) && <ContactLinks p={p} hi={hi} disabled={disabled} />}
    </section>
  )
  const credentials = <Credentials key="details" p={p} hi={hi} opened={openDetails} />
  const search = (
    <Search
      key={[path, shop.version, p.hospital, view, layout].join('-')}
      first={first}
      total={items.length}
      version={shop.version}
      checked={shop.checked ? date(shop.checked, hi) : ''}
      overdue={late(shop.checked)}
      hospital={p.hospital}
      hi={hi}
      pageSize={count}
      path={preview ? '' : path}
      insights={!disabled && tier === 'Premium'}
      layout={layout}
    />
  )
  return (
    <div className={styles.store} data-layout={layout} data-preview={preview} style={css}>
      {!disabled && tier !== 'Basic' && <Visit path={path} />}
      <a href="#shop-content" className={styles.skip}>
        {hi ? 'मुख्य सामग्री पर जाएँ' : 'Skip to content'}
      </a>
      <header className={styles.header}>
        <div className={styles.headerBody}>
          <div className={styles.identity}>
            {tier !== 'Basic' && p.logo?.startsWith('data:image/webp;base64,') && (
              <Image src={p.logo} unoptimized width={66} height={66} alt="" />
            )}
            <div>
              <h1>{p.name || (hi ? 'आपकी फ़ार्मेसी' : 'Your pharmacy')}</h1>
              <div className={styles.district}>
                <MapPin aria-hidden="true" size={18} />
                {p.district ? p.district + ', ' : ''}
                {hi ? 'उत्तर प्रदेश' : 'Uttar Pradesh'}
              </div>
            </div>
          </div>
          <a className={styles.language} href={href(view, hi ? 'en' : 'hi')} lang={hi ? 'en' : 'hi'}>
            {hi ? 'English' : 'हिंदी'}
          </a>
          <ContactLinks p={p} hi={hi} disabled={disabled} />
          {disabled && (
            <div className={styles.demo}>
              {demo
                ? hi
                  ? 'काल्पनिक दुकान · फ़ोन और रास्ता बंद हैं'
                  : 'Demo store · Calls and directions disabled'
                : hi
                  ? 'निजी पूर्वावलोकन · संपर्क लिंक बंद हैं'
                  : 'Private preview · Contact links disabled'}
            </div>
          )}
        </div>
      </header>
      <nav className={styles.nav} aria-label={hi ? 'दुकान' : 'Shop'}>
        <div>
          {links.map(([to, Icon, label]) => (
            <a key={to} href={href(to)} aria-current={view === to ? 'page' : undefined}>
              <Icon size={20} aria-hidden="true" />
              {label}
            </a>
          ))}
        </div>
      </nav>
      <div className={styles.body} id="shop-content">
        {contact ? (
          <>
            {location}
            {credentials}
            <a href={href('medicines')} className={styles.more}>
              {hi ? 'दवाओं की सूची देखें' : 'Browse medicines'} <ChevronRight size={18} />
            </a>
          </>
        ) : (
          <>
            {home && layout === 1 && location}
            {home && layout === 2 && credentials}
            {home && layout === 9 && (
              <div className={styles.columns}>
                {location}
                {credentials}
              </div>
            )}
            <div className={home && layout === 5 ? styles.sidebar : styles.single}>
              <div>
                {search}
                {home && items.length > count && (
                  <a href={href('medicines')} className={styles.more}>
                    {hi ? 'सभी दवाएँ' : 'All medicines'} <ChevronRight size={18} />
                  </a>
                )}
              </div>
              <div>
                {!(home && [2, 9].includes(layout)) && credentials}
                {home && ![1, 9].includes(layout) && location}
              </div>
            </div>
          </>
        )}
        <p className={styles.disclaimer}>
          {hi
            ? 'जहाँ ज़रूरी हो, डॉक्टर का वैध पर्चा साथ लाएँ। यह सूची केवल जानकारी के लिए है।'
            : 'Bring a valid prescription where required. This list is for information only.'}
        </p>
      </div>
      <footer className={styles.footer}>
        {!preview && !demo && tier !== 'Premium' && (
          <a href={'/' + lang + '/districts/' + slugify(p.district)}>{p.district}</a>
        )}
        {demo && <a href={'/' + lang}>{hi ? 'Pharmly पर वापस जाएँ' : 'Back to Pharmly'}</a>}
        {tier !== 'Premium' && !demo && (
          <a href={'/' + lang}>{hi ? 'Pharmly द्वारा संचालित' : 'Powered by Pharmly'}</a>
        )}
        {!preview && <a href={'/' + lang + '/privacy'}>{hi ? 'गोपनीयता' : 'Privacy'}</a>}
      </footer>
    </div>
  )
}
