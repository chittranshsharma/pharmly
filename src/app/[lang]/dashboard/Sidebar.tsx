'use client'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import {
  LayoutDashboard,
  Package,
  Store,
  Palette,
  QrCode,
  ChartNoAxesCombined,
  CreditCard,
  Settings,
} from 'lucide-react'
export default function Sidebar({ lang, staff }: { lang: string; staff: boolean }) {
  const path = usePathname()
  return (
    <nav>
      {[LayoutDashboard, Package, Store, Palette, QrCode, ChartNoAxesCombined, CreditCard, Settings].map(
        (Icon, i) => {
          if (staff && i !== 1) return null
          const href =
            '/' +
            lang +
            '/dashboard' +
            ['', '/stock', '/store', '/appearance', '/qr', '/analytics', '/plan', '/settings'][i]
          return (
            <Link key={href} href={href} aria-current={path === href ? 'page' : undefined}>
              <Icon size={19} />
              {
                (lang === 'hi'
                  ? ['डैशबोर्ड', 'स्टॉक', 'दुकान', 'डिज़ाइन', 'QR और पोस्टर', 'रिपोर्ट', 'प्लान', 'सेटिंग्स']
                  : [
                      'Overview',
                      'Stock',
                      'Store details',
                      'Appearance',
                      'QR & poster',
                      'Analytics',
                      'Plan & billing',
                      'Settings',
                    ])[i]
              }
            </Link>
          )
        },
      )}
    </nav>
  )
}
