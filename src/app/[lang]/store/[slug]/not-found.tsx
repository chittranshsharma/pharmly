'use client'
import { usePathname } from 'next/navigation'
export default function Unavailable() {
  const hi = usePathname().startsWith('/hi/')
  return (
    <main className="panel stack" style={{ maxWidth: 520, margin: '12vh auto' }}>
      <h1>{hi ? 'दुकान उपलब्ध नहीं है' : 'Store unavailable'}</h1>
      <p>
        {hi
          ? 'कृपया वेबसाइट का पता जाँचें या दुकान से संपर्क करें।'
          : 'Check the website address or contact the pharmacy.'}
      </p>
    </main>
  )
}
