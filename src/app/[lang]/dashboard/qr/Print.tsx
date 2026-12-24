'use client'
import { Printer } from 'lucide-react'

export default function Print({ hi }: { hi: boolean }) {
  return (
    <button className="btn secondary" onClick={() => window.print()}>
      <Printer size={17} />
      {hi ? 'A4 पोस्टर प्रिंट करें' : 'Print A4 poster'}
    </button>
  )
}
