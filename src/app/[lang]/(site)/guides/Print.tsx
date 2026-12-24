'use client'

import { Printer } from 'lucide-react'

export default function Print({ hi }: { hi: boolean }) {
  return (
    <button type="button" className="btn secondary no-print" onClick={() => window.print()}>
      <Printer size={16} aria-hidden />
      {hi ? 'प्रिंट करें या PDF सहेजें' : 'Print or save PDF'}
    </button>
  )
}
