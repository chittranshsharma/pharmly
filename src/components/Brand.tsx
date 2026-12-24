'use client'
import { usePathname } from 'next/navigation'
import Link from 'next/link'
import { Languages } from 'lucide-react'
export function Brand({ lang }: { lang: string }) {
  return (
    <Link className="brand" href={'/' + lang}>
      <svg width="33" height="33" viewBox="0 0 36 36" fill="currentColor" aria-hidden="true">
        {[0, 90, 180, 270].map((a) => (
          <path key={a} transform={'rotate(' + a + ' 18 18)'} d="M12 6Q12 1 17 1H23V9Q23 13 19 13H12Z" />
        ))}
      </svg>
      Pharmly
    </Link>
  )
}
export function Language({ lang }: { lang: string }) {
  const path = usePathname()
  const target = lang === 'hi' ? 'en' : 'hi'
  return (
    <Link className="language" href={path.replace(/^\/(hi|en)\b/, '/' + target)} lang={target}>
      <Languages size={17} />
      {target === 'hi' ? 'हिंदी' : 'English'}
    </Link>
  )
}
