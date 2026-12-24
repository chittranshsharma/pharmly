import QRCode from 'qrcode'
import Image from 'next/image'
import { publicState, storePath, validSlug } from '@/lib/store'
import type { Shop } from '@/lib/model'
import styles from './poster.module.css'

export async function posterCode(shop: Shop, hi: boolean) {
  if (publicState(shop) !== 'live' || !validSlug(shop.slug) || shop.slug === 'sample') return null
  const url = new URL(
    storePath(hi ? 'hi' : 'en', shop.slug),
    process.env.SITE_URL || 'http://localhost:3000',
  ).href
  const png = await QRCode.toDataURL(url, {
    // Use an integral module size so printed squares have equal width.
    scale: 32,
    margin: 4,
    errorCorrectionLevel: 'M',
    color: { dark: '#071931', light: '#ffffff' },
  })
  return { url, png }
}
type Props = {
  shop: Shop
  code: { url: string; png: string }
  hi: boolean
  local: boolean
}

export function Poster({ shop, code, hi, local }: Props) {
  const p = shop.profile
  return (
    <article className={styles.poster}>
      <header>
        {local && <small>{hi ? 'केवल स्थानीय परीक्षण' : 'Local test only'}</small>}
        <h2>{p.name}</h2>
        <p>{p.address}</p>
      </header>
      <h3>{hi ? 'दवा की उपलब्धता देखने के लिए स्कैन करें' : 'Scan to check availability'}</h3>
      <div className={styles.frame}>
        <Image
          unoptimized
          loading="eager"
          src={code.png}
          width={1600}
          height={1600}
          alt={hi ? 'दुकान की वेबसाइट का QR कोड' : 'QR code for the pharmacy website'}
        />
      </div>
      <strong>{code.url}</strong>
      <aside>
        {p.phone && <b>+91 {p.phone}</b>}
        <div>
          {hi ? 'लाइसेंस धारक' : 'Licence holder'} · {p.holder}
        </div>
        {p.licences.map(({ form, number }, i) => (
          <span key={i}>
            {hi ? 'फ़ॉर्म' : 'Form'} {form} · {number}
          </span>
        ))}
      </aside>
    </article>
  )
}
