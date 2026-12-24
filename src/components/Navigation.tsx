'use client'
import { useRef, useState } from 'react'
import { Brand, Language } from './Brand'
import Link from 'next/link'
import { Menu, X } from 'lucide-react'
export default function Navigation({ lang, contact }: { lang: string; contact: React.ReactNode }) {
  const hi = lang === 'hi',
    base = '/' + lang
  const [open, set] = useState(false)
  const menuButton = useRef<HTMLButtonElement>(null)
  return (
    <header
      className="top no-print"
      onKeyDown={(e) => {
        if (e.key === 'Escape' && open) {
          set(false)
          menuButton.current?.focus()
        }
      }}
    >
      <div className="wrap">
        <Brand lang={lang} />
        <nav
          id="site-navigation"
          aria-label={hi ? 'मुख्य मेन्यू' : 'Primary'}
          className={open ? 'open' : ''}
          onClick={() => set(false)}
        >
          {[
            [base + '#how', hi ? 'कैसे बनाएँ' : 'How it works'],
            [base + '/pricing', hi ? 'कीमत' : 'Pricing'],
            [base + '/guides', hi ? 'मदद' : 'Help'],
            [base + '/contact', hi ? 'संपर्क' : 'Contact'],
          ].map(([href, t]) => (
            <Link href={href} key={t}>
              {t}
            </Link>
          ))}
          <Link href={base + '/register'} className="mobileOnly">
            {hi ? 'मुफ़्त शुरू करें' : 'Start free trial'}
          </Link>
          <Link href={base + '/login'} className="mobileOnly">
            {hi ? 'लॉग इन' : 'Sign in'}
          </Link>
        </nav>
        <div className="navTools">
          <Language lang={lang} />
          <Link className="loginNav" href={base + '/login'}>
            {hi ? 'लॉग इन' : 'Sign in'}
          </Link>
          {contact}
          <button
            className="mobileOnly"
            ref={menuButton}
            aria-controls="site-navigation"
            aria-label={hi ? 'मेन्यू' : 'Menu'}
            aria-expanded={open}
            onClick={() => {
              set(!open)
              if (!open)
                requestAnimationFrame(() =>
                  document
                    .querySelector<HTMLAnchorElement>('#site-navigation.open a')
                    ?.focus({ preventScroll: true }),
                )
            }}
          >
            {open ? <X /> : <Menu />}
          </button>
        </div>
      </div>
    </header>
  )
}
