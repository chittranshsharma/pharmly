'use client'

import { useState } from 'react'
import Script from 'next/script'
import { useRouter } from 'next/navigation'

type CheckoutWindow = Window & {
  Razorpay?: new (options: Record<string, unknown>) => { open: () => void }
}

export default function Checkout({
  lang,
  orderId,
  amount,
  keyId,
}: {
  lang: string
  orderId: string
  amount: number
  keyId: string
}) {
  const router = useRouter()
  const [loaded, setLoaded] = useState(false)
  const [error, setError] = useState(false)
  function start() {
    const Provider = (window as CheckoutWindow).Razorpay
    if (!Provider) return setError(true)
    new Provider({
      order_id: orderId,
      key: keyId,
      amount,
      currency: 'INR',
      name: 'Pharmly',
      description: lang === 'hi' ? 'वार्षिक वेबसाइट सेवा' : 'Annual website service',
      handler: () => router.refresh(),
      modal: { ondismiss: () => router.refresh() },
    }).open()
  }
  return (
    <>
      <Script
        src="https://checkout.razorpay.com/v1/checkout.js"
        onReady={() => setLoaded(true)}
        onError={() => setError(true)}
      />
      {error && (
        <p role="alert">{lang === 'hi' ? 'भुगतान पेज उपलब्ध नहीं है।' : 'Checkout is unavailable.'}</p>
      )}
      <div className="row">
        <button className="btn" disabled={!loaded} onClick={start}>
          {lang === 'hi' ? 'Razorpay पर भुगतान करें' : 'Pay with Razorpay'}
        </button>
        <button className="btn secondary" onClick={() => router.refresh()}>
          {lang === 'hi' ? 'स्थिति जाँचें' : 'Refresh status'}
        </button>
      </div>
    </>
  )
}
