import { Phone } from 'lucide-react'
import { supportNumber, supportDisplay } from '@/lib/web'
import styles from './enquiry.module.css'

export function Call({ hi }: { hi: boolean }) {
  return (
    <a
      href={'tel:+' + supportNumber}
      className={styles.phone}
      aria-label={(hi ? 'फ़ोन करें ' : 'Call Pharmly ') + supportDisplay}
    >
      <Phone size={18} aria-hidden="true" />
      <span dir="ltr">{supportDisplay}</span>
    </a>
  )
}

export default function Enquiry({ hi, fixed = false }: { hi: boolean; fixed?: boolean }) {
  const message = hi
    ? 'नमस्ते, मुझे अपने मेडिकल स्टोर की वेबसाइट बनवानी है। कृपया Pharmly के बारे में बताइए।'
    : 'Hi, I’d like to know more about a Pharmly website for my pharmacy.'
  return (
    <div className={(fixed ? styles.dock : styles.links) + ' no-print'}>
      <Call hi={hi} />
      <a
        className={styles.whatsapp}
        href={'https://wa.me/' + supportNumber + '?text=' + encodeURIComponent(message)}
        target="_blank"
        rel="noopener noreferrer"
        aria-label={hi ? 'WhatsApp पर हमसे बात करें' : 'Chat with us on WhatsApp'}
      >
        <svg aria-hidden="true" width="23" height="23" viewBox="0 0 24 24" fill="currentColor">
          <path
            fillRule="evenodd"
            d="M12 1.4a10.55 10.55 0 0 0-9.18 15.76L1.3 22.8l5.78-1.51A10.55 10.55 0 1 0 12 1.4Zm0 1.9a8.65 8.65 0 1 1-4.45 16.07l-.34-.2-3.24.86.86-3.15-.23-.36A8.65 8.65 0 0 1 12 3.3Zm-3.2 3.9c-.39 0-.79.13-1.1.49-.44.48-1.04 1.19-1.04 2.38 0 1.25.89 2.55 1.05 2.78.2.27 2.04 3.25 5.12 4.42 1.64.64 2.26.56 2.99.37.61-.16 1.76-.93 1.99-1.74.23-.78.18-1.42.1-1.55-.08-.13-.26-.2-.54-.34l-2.15-1c-.29-.13-.46-.19-.66.12l-1.04 1.26c-.19.24-.37.26-.66.12a7.43 7.43 0 0 1-3.35-2.89c-.2-.34.04-.52.21-.74.53-.6.88-.96.68-1.45L9.47 7.6c-.14-.38-.36-.4-.67-.4Z"
          />
        </svg>
        {fixed
          ? hi
            ? 'WhatsApp करें'
            : 'Chat with us'
          : hi
            ? 'WhatsApp पर बात करें'
            : 'Chat on WhatsApp'}
      </a>
    </div>
  )
}
