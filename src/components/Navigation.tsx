'use client'
import { useState } from 'react'
import { Brand, Language } from './Brand'
import Link from 'next/link'
import { Menu, X } from 'lucide-react'
export default function Navigation({ lang }: { lang: string }) {
  const hi = lang === 'hi',
    base = '/' + lang
  const [open, set] = useState(false)
  return (
    <header
      className="top no-print"
      onKeyDown={(e) => {
        if (e.key === 'Escape') set(false)
      }}
    >
      <div className="wrap">
        <Brand lang={lang} />
        <nav
          aria-label={hi ? 'मुख्य मेन्यू' : 'Primary'}
          className={open ? 'open' : ''}
          onClick={() => set(false)}
        >
          {[
            [base + '#features', hi ? 'सुविधाएँ' : 'Features'],
            [base + '#how', hi ? 'कैसे काम करता है' : 'How it works'],
            [base + '/pricing', hi ? 'कीमत' : 'Pricing'],
            [base + '/guides', hi ? 'गाइड' : 'Guides'],
            [base + '/contact', hi ? 'संपर्क' : 'Contact'],
          ].map(([href, t]) => (
            <Link href={href} key={t}>
              {t}
            </Link>
          ))}
          <Link href={base + '/login'} className="mobileOnly">
            {hi ? 'लॉग इन' : 'Sign in'}
          </Link>
        </nav>
        <div className="navTools">
          <Language lang={lang} />
          <Link className="loginNav" href={base + '/login'}>
            {hi ? 'लॉग इन' : 'Sign in'}
          </Link>
          <Link className="btn trialNav" href={base + '/register'}>
            {hi ? 'मुफ़्त शुरू करें' : 'Start free trial'}
          </Link>
          <button
            className="mobileOnly"
            aria-label="Menu"
            aria-expanded={open}
            onClick={() => set(!open)}
          >
            {open ? <X /> : <Menu />}
          </button>
        </div>
      </div>
    </header>
  )
}
