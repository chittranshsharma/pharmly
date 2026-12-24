import { randomUUID } from 'node:crypto'
import { redirect } from 'next/navigation'
import Link from 'next/link'
import { CircleCheck, CalendarDays } from 'lucide-react'
import { assertOrigin, requireAccount, staff, throttle } from '@/lib/auth'
import { canPay, createOrder, ordersFor, policy, refundDays } from '@/lib/billing'
import { eligible } from '@/lib/billing-core'
import { getShop, local } from '@/lib/shops'
import { plans, type Tier } from '@/lib/model'
import Checkout from './Checkout'
import styles from './plan.module.css'

const isExpired = (until: number) => until <= Date.now()
export default async function Page({
  params,
  searchParams,
}: {
  params: Promise<{ lang: string }>
  searchParams: Promise<{ order?: string; error?: string }>
}) {
  const lang = (await params).lang === 'hi' ? 'hi' : 'en'
  const t = (en: string, hi: string) => (lang === 'hi' ? hi : en)
  const owner = await requireAccount(lang)
  const base = '/' + lang + '/dashboard'
  if (owner.role !== 'owner') redirect(base)
  const query = await searchParams
  const [shop, seats, orders] = await Promise.all([
    getShop(owner.shopId),
    staff(owner),
    ordersFor(owner.shopId),
  ])
  const selected = orders.find((o) => o.id === query.order)
  const date = (time: number) =>
    new Intl.DateTimeFormat(lang === 'hi' ? 'hi-IN' : 'en-IN', {
      timeZone: 'Asia/Kolkata',
      dateStyle: 'medium',
      timeStyle: 'short',
    }).format(time)
  const price = (value: number) => '₹' + value.toLocaleString('en-IN')
  const labels = {
    pending: t('Awaiting confirmation', 'पुष्टि बाकी'),
    paid: t('Paid', 'भुगतान हुआ'),
    refunded: t('Refund processed', 'रिफ़ंड संसाधित'),
    review: t('Under review', 'समीक्षा जारी'),
    failed: t('Payment failed', 'भुगतान विफल'),
  }
  const nonce = randomUUID()
  const expired = isExpired(shop.until)
  async function purchase(form: FormData) {
    'use server'
    await assertOrigin()
    const account = await requireAccount(lang)
    if (account.role !== 'owner' || !(await throttle('pay:' + account.id, 10, 600000)))
      redirect(base + '/plan?error=1')
    let id: string
    try {
      id = (await createOrder(account, String(form.get('tier')) as Tier, nonce)).id
    } catch {
      redirect(base + '/plan?error=1')
    }
    redirect(base + '/plan?order=' + encodeURIComponent(id))
  }
  return (
    <div className={'stack ' + styles.page}>
      <header>
        <p className="eyebrow">{t('Website subscription', 'वेबसाइट सदस्यता')}</p>
        <h1>{t('Plan & billing', 'प्लान और भुगतान')}</h1>
      </header>
      <div className={'panel row ' + styles.current}>
        <CalendarDays size={30} />
        <div>
          <h2>
            {shop.tier} {shop.trial ? t('trial', 'ट्रायल') : t('annual', 'वार्षिक')}
          </h2>
          <p>
            {expired ? t('Expired', 'समाप्त') : t('Active until', 'इस समय तक सक्रिय')}{' '}
            {shop.until > 0 ? date(shop.until) + ' IST' : ''}
          </p>
        </div>
        <span>{t('Manual renewal', 'मैन्युअल नवीनीकरण')}</span>
      </div>
      {query.error && (
        <p role="alert" className="error">
          {t(
            'Checkout could not start. Check your plan limits or contact support.',
            'भुगतान शुरू नहीं हुआ। प्लान सीमा जाँचें या सहायता लें।',
          )}
        </p>
      )}
      {local && (
        <div className="notice">
          {t(
            'Local simulation only. Test payments activate the website plan without charging you.',
            'केवल स्थानीय परीक्षण। बिना पैसे कटे परीक्षण भुगतान से वेबसाइट प्लान सक्रिय होगा।',
          )}
        </div>
      )}
      {selected && (
        <section aria-live="polite" className="panel stack">
          <h2>
            {selected.tier} · {price(selected.amount / 100)} · {labels[selected.state]}
          </h2>
          {selected.state === 'pending' && !local && canPay() && (
            <Checkout
              lang={lang}
              orderId={selected.id}
              amount={selected.amount}
              keyId={process.env.RAZORPAY_KEY_ID!}
            />
          )}
          {selected.state === 'paid' && (
            <p>
              {t(
                'Your plan is active. Publish your store separately when you are ready.',
                'आपका प्लान सक्रिय है। तैयार होने पर अपनी दुकान अलग से प्रकाशित करें।',
              )}
            </p>
          )}
        </section>
      )}
      <div>
        <h2>{t('Choose one year of access', 'एक साल का प्लान चुनें')}</h2>
        <p className="muted">
          {t(
            'Prepaid website service only. No automatic charges. A paid plan replaces the trial today. Early renewals extend your remaining paid time. Plan changes apply immediately.',
            'सिर्फ़ वेबसाइट सेवा के लिए अग्रिम भुगतान। अपने आप पैसे नहीं कटेंगे। भुगतान पर ट्रायल समाप्त होगा। जल्दी नवीनीकरण पर बचे हुए भुगतान समय में एक साल जुड़ेगा। प्लान तुरंत बदलेगा।',
          )}
        </p>
      </div>
      <form action={purchase} className={styles.options}>
        {(Object.keys(plans) as Tier[]).map((tier) => {
          const p = plans[tier]
          const ok = eligible(shop, tier, seats.length)
          return (
            <article className={'panel ' + styles.option} key={tier}>
              <h3>{tier}</h3>
              <p>
                <strong>{price(p.price)}</strong> {t('/ year', '/ वर्ष')}
              </p>
              <ul>
                {[
                  p.limit.toLocaleString('en-IN') + t(' medicines', ' दवाएँ'),
                  p.layouts + t(' layouts', ' डिज़ाइन'),
                  p.history + t(' days of history', ' दिन का इतिहास'),
                  tier === 'Premium'
                    ? t('Up to 5 staff', '5 स्टाफ तक')
                    : t('Owner access', 'मालिक की पहुँच'),
                ].map((feature) => (
                  <li key={feature}>
                    <CircleCheck aria-hidden size={16} />
                    {feature}
                  </li>
                ))}
              </ul>
              {!ok ? (
                <p className="muted">
                  {t(
                    'Reduce your list, switch to an included design or remove staff before changing plans.',
                    'प्लान बदलने से पहले सूची छोटी करें, उपलब्ध डिज़ाइन चुनें या स्टाफ हटाएँ।',
                  )}
                </p>
              ) : canPay() ? (
                <button className="btn" name="tier" value={tier}>
                  {local
                    ? t('Simulate payment', 'परीक्षण भुगतान')
                    : shop.tier === tier && !shop.trial
                      ? t('Renew', 'नवीनीकरण')
                      : t('Choose', 'चुनें')}{' '}
                  · {tier}
                </button>
              ) : (
                <Link className="btn secondary" href={'/' + lang + '/contact'}>
                  {t('Ask about billing', 'भुगतान की जानकारी लें')}
                </Link>
              )}
            </article>
          )
        })}
      </form>
      <section className="panel stack">
        <h2>{t('Terms and refunds', 'शर्तें और रिफ़ंड')}</h2>
        <p>
          {t(
            'Access starts after verified payment. Stop by letting your plan expire. For duplicate charges, delayed activation or a refund, contact support with the order ID. Approved refunds return to the original payment method.',
            'भुगतान की पुष्टि के बाद सेवा शुरू होती है। जारी न रखने के लिए प्लान समाप्त होने दें। दोहरे भुगतान, देरी या रिफ़ंड के लिए ऑर्डर आईडी के साथ सहायता लें। स्वीकृत रिफ़ंड मूल भुगतान माध्यम में जाएगा।',
          )}
        </p>
        {refundDays !== undefined && refundDays > 0 && (
          <p>
            {t('First-term refund request window in days', 'पहले वर्ष के रिफ़ंड अनुरोध की अवधि (दिन)')} ·{' '}
            {refundDays}. {t('Renewals excluded.', 'नवीनीकरण पर लागू नहीं।')}
          </p>
        )}
        <div className="row">
          <Link href={'/' + lang + '/terms'}>
            {t('Service terms', 'सेवा की शर्तें')} {policy}
          </Link>
          <Link href={'/' + lang + '/refunds'}>{t('Refund policy', 'रिफ़ंड नीति')}</Link>
          <Link href={base + '/settings'}>{t('Contact support', 'सहायता लें')}</Link>
        </div>
      </section>
      <section className="panel stack">
        <h2>{t('Payment history', 'भुगतान इतिहास')}</h2>
        {!orders.length && <p className="muted">{t('No payments yet.', 'अभी कोई भुगतान नहीं हुआ है।')}</p>}
        {orders.map((o) => (
          <div key={o.id} className={styles.receipt}>
            <strong>
              {o.tier} · {price(o.amount / 100)} · {labels[o.state]}
            </strong>
            <div>
              {date(o.created)} IST · {o.id}
            </div>
            {o.refundState === 'requested' && (
              <p>{t('Refund requested. Awaiting confirmation.', 'रिफ़ंड अनुरोध भेजा गया। पुष्टि बाकी।')}</p>
            )}
            {o.refundState === 'failed' && (
              <p>{t('Refund failed. Contact support.', 'रिफ़ंड विफल। सहायता लें।')}</p>
            )}
            {o.state === 'pending' && !local && (
              <Link href={base + '/plan?order=' + o.id}>{t('Check payment', 'भुगतान जाँचें')}</Link>
            )}
          </div>
        ))}
      </section>
    </div>
  )
}
