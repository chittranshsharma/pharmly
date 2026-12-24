import '@fontsource-variable/manrope'
import '@fontsource/noto-sans-devanagari/400.css'
import '@fontsource/noto-sans-devanagari/700.css'
import './global.css'
import { notFound } from 'next/navigation'
import type { Metadata } from 'next'
export const metadata: Metadata = {
  metadataBase: new URL(process.env.SITE_URL || 'http://localhost:3000'),
  title: { default: 'Pharmly by Sunniva AI', template: '%s | Pharmly' },
  description: 'Create a pharmacy website, import a stock list and share a counter QR with Pharmly.',
  robots: { index: false, follow: false },
  icons: { icon: '/mark.svg' },
}
export default async function Layout({
  params,
  children,
}: {
  params: Promise<{ lang: string }>
  children: React.ReactNode
}) {
  const { lang } = await params
  if (!['en', 'hi'].includes(lang)) notFound()
  return (
    <html lang={lang}>
      <body>{children}</body>
    </html>
  )
}
