import { requireAccount, logout } from '@/lib/auth'
import { getShop, local } from '@/lib/shops'
import { redirect } from 'next/navigation'
import { Language, Brand } from '@/components/Brand'
import Link from 'next/link'
import { LogOut } from 'lucide-react'
import Sidebar from './Sidebar'
import './dashboard.css'
import type { Route } from '@/lib/web'
export default async function Layout({ params, children }: Route & { children: React.ReactNode }) {
  const { lang } = await params,
    h = lang === 'hi'
  const a = await requireAccount(lang)
  if (a.role === 'ops') redirect('/' + lang + '/ops')
  const s = await getShop(a.shopId)
  return (
    <div className="desk">
      <aside className="side no-print">
        <Brand lang={lang} />
        <Sidebar lang={lang} staff={a.role === 'staff'} />
        <div className="asideEnd">
          <p>
            {s.tier} {s.trial ? (h ? 'ट्रायल' : 'trial') : ''}
          </p>
          <small>
            {new Date(s.until).toLocaleDateString('en-IN', {
              dateStyle: 'medium',
              timeZone: 'Asia/Kolkata',
            })}
          </small>
        </div>
      </aside>
      <div className="deskBody">
        <header className="deskTop no-print">
          <strong>{s.profile.name || a.name}</strong>
          {local && <small>{h ? 'स्थानीय टेस्ट' : 'Local test'}</small>}
          <div className="row">
            {a.role === 'owner' && (
              <Link href={'/' + lang + '/dashboard/preview'}>{h ? 'पूर्वावलोकन' : 'Preview'}</Link>
            )}
            <Language lang={lang} />
            <form action={logout}>
              <button aria-label={h ? 'लॉग आउट' : 'Sign out'} title="Sign out">
                <LogOut size={18} />
              </button>
            </form>
          </div>
        </header>
        <main className="workspace">{children}</main>
      </div>
    </div>
  )
}
