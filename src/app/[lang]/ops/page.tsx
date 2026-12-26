import { notFound, redirect } from 'next/navigation'
import { Brand, Language } from '@/components/Brand'
import { requireAccount, assertOrigin, logout } from '@/lib/auth'
import { requestRefund, refundEligibility, type Order } from '@/lib/billing'
import { identity, reviewShop, resolveCase, type Case } from '@/lib/cases'
import { segment, endingSoon, pendingCallback } from './metrics'
import { memberCount, list, local } from '@/lib/db'
import type { Delivery } from '@/lib/messages'
import type { Shop } from '@/lib/model'
import styles from './ops.module.css'

export const metadata = { robots: { index: false, follow: false } }
export default async function Page({
  params,
  searchParams,
}: {
  params: Promise<{ lang: string }>
  searchParams: Promise<{ error?: string; view?: string }>
}) {
  const lang = (await params).lang === 'hi' ? 'hi' : 'en'
  const me = await requireAccount(lang)
  if (me.role !== 'ops') notFound()
  const t = (en: string, hi: string) => (lang === 'hi' ? hi : en)
  const format = (time: number) =>
    new Intl.DateTimeFormat(lang === 'hi' ? 'hi-IN' : 'en-IN', {
      dateStyle: 'medium',
      timeStyle: 'short',
      timeZone: 'Asia/Kolkata',
    }).format(time)
  const [cases, shops, orders, deliveries, total] = await Promise.all([
    list<Case>('case:'),
    list<Shop>('shop:'),
    list<Order>('order:'),
    list<Delivery>('delivery:'),
    memberCount(),
  ])
  const inbox = cases
    .map((c) => c.value)
    .filter((c) => c.state === 'open')
    .sort((a, b) => a.created - b.created)
  const reviews = shops.map((s) => s.value).filter((s) => s.slug && !s.closed)
  const failed = deliveries.filter((d) => d.value.state === 'failed')
  const payments = orders
    .map((o) => o.value)
    .filter((o) => ['paid', 'review', 'refunded'].includes(o.state))
    .sort((a, b) => b.created - a.created)
  const queue = reviews.filter((s) => !s.approved || s.held)
  const { error, view } = await searchParams
  const callbacks = inbox.filter(pendingCallback)
  const requests = view === 'callbacks' ? callbacks : inbox
  const now = new Date().getTime()
  const counts = {
    closed: 0,
    paused: 0,
    ended: 0,
    lapsed: 0,
    ongoing: 0,
    subscribed: 0,
    soon: 0,
  }
  for (const { value: shop } of shops) {
    counts[segment(shop, now)]++
    if (endingSoon(shop, now)) counts.soon++
  }
  const path = '/' + lang + '/ops'
  function label(value: string) {
    const labels: Record<string, string> = {
      paid: 'भुगतान हुआ',
      review: 'समीक्षा जारी',
      refunded: 'रिफ़ंड संसाधित',
      requested: 'अनुरोध भेजा गया',
      processed: 'संसाधित',
      failed: 'विफल',
      stock: 'स्टॉक',
      renewal: 'नवीनीकरण',
      email: 'ईमेल',
      whatsapp: 'WhatsApp',
      Delete: 'खाता हटाएँ',
      Refund: 'रिफ़ंड',
      Callback: 'कॉल का अनुरोध',
      Support: 'सहायता',
      Correction: 'सुधार',
      Grievance: 'शिकायत',
      Privacy: 'गोपनीयता',
    }
    return lang === 'hi' && Object.hasOwn(labels, value) ? labels[value] : value
  }
  async function act(form: FormData) {
    'use server'
    await assertOrigin()
    const actor = await requireAccount(lang)
    if (actor.role !== 'ops') notFound()
    const action = String(form.get('action') || '')
    const id = String(form.get('id') || '')
    try {
      if (!/^[A-Za-z0-9_-]{1,80}$/.test(id)) throw Error('Invalid record')
      if (['close', 'refund', 'release'].includes(action) && form.get('confirm') !== 'on')
        throw Error('Confirm')
      if (action === 'approve' || action === 'hold' || action === 'release') {
        await reviewShop(actor, id, action, String(form.get('digest')))
      } else if (action === 'resolve' || action === 'close')
        await resolveCase(actor, id, action === 'close')
      else if (action === 'refund') {
        if (!(await requestRefund(actor, id))) throw Error('Review required')
      } else throw Error('Unknown decision')
    } catch {
      redirect(path + '?error=1')
    }
    redirect(view === 'callbacks' ? path + '?view=callbacks#inbox' : path)
  }
  function shopControl(shop: Shop) {
    const p = shop.profile
    return (
      <article id={'shop-' + shop.id} key={shop.id} className="panel stack">
        <div>
          <h3>{p.name || shop.slug}</h3>
          <p className="muted">
            /{shop.slug} ·{' '}
            {shop.held
              ? t('On hold', 'रोका गया')
              : shop.approved
                ? t('Approved', 'स्वीकृत')
                : t('Review needed', 'समीक्षा बाकी')}
          </p>
        </div>
        {!shop.approved && (
          <div>
            <p>
              {p.address} · {p.district} · {p.phone}
            </p>
            <p>
              {t('Licence holder', 'लाइसेंस धारक')} · {p.holder}
            </p>
            {p.licences.map((l, i) => (
              <p key={i}>
                {l.form} · {l.number} · {t('Expires', 'समाप्ति')} {l.expiry}
              </p>
            ))}
            <p>
              {t('Pharmacist', 'फ़ार्मासिस्ट')} · {p.pharmacist} · {p.registration} · {p.council}
            </p>
            <p>
              {p.hospital
                ? t('Hospital pharmacy', 'अस्पताल फ़ार्मेसी')
                : t('Retail pharmacy', 'रिटेल फ़ार्मेसी')}
            </p>
          </div>
        )}
        <form className="row" action={act}>
          <input type="hidden" name="id" value={shop.id} />
          <input type="hidden" name="digest" value={identity(shop)} />
          {!shop.held && !shop.approved && (
            <button className="btn" name="action" value="approve">
              {t('Approve identity', 'पहचान स्वीकृत करें')}
            </button>
          )}
          {shop.held ? (
            <>
              <label>
                <input name="confirm" type="checkbox" required />{' '}
                {t('Release this hold', 'रोक हटाने की पुष्टि')}
              </label>
              <button className="btn secondary" name="action" value="release">
                {t('Release', 'रोक हटाएँ')}
              </button>
            </>
          ) : (
            <button className="btn secondary" name="action" value="hold">
              {t('Suspend listing', 'लिस्टिंग रोकें')}
            </button>
          )}
        </form>
      </article>
    )
  }
  return (
    <main className={styles.main}>
      <div className="stack">
        <header className="row">
          <Brand lang={lang} />
          <Language lang={lang} />
          <form action={logout}>
            <button className="btn secondary">{t('Sign out', 'साइन आउट')}</button>
          </form>
        </header>
        <h1>{t('Operations', 'संचालन')}</h1>
        {local && (
          <p className="notice">
            {t(
              'Local review only. Approvals, payments and refunds are simulated.',
              'केवल स्थानीय समीक्षा। स्वीकृति, भुगतान और रिफ़ंड परीक्षण हैं।',
            )}
          </p>
        )}
        {error && (
          <p role="alert" className="error">
            {t(
              'The action could not be completed. Check the current record and provider status before retrying.',
              'कार्रवाई पूरी नहीं हुई। दोबारा कोशिश से पहले रिकॉर्ड और सेवा की स्थिति जाँचें।',
            )}
          </p>
        )}
        <section className={styles.overview} aria-label={t('Overview', 'एक नज़र में')}>
          <div className={styles.headline}>
            <a href={path + '/users'}>
              <span>{t('Registered users', 'पंजीकृत उपयोगकर्ता')} ↗</span>
              <strong>{total}</strong>
            </a>
            <a href={path + '?view=callbacks#inbox'}>
              <span>{t('Pending callbacks', 'बाकी कॉल')} ↗</span>
              <strong>{callbacks.length}</strong>
            </a>
          </div>
          <div className={styles.figures}>
            {(
              [
                ['subscribed', t('Active subscriptions', 'सक्रिय सदस्यताएँ')],
                ['ongoing', t('Ongoing trials', 'जारी ट्रायल')],
                ['ended', t('Expired trials', 'समाप्त ट्रायल')],
                ['soon', t('Trials ending in 3 days or less', '3 दिन में खत्म होने वाले ट्रायल')],
              ] as const
            ).map(([key, title]) => (
              <a key={key} href={path + '/users?filter=' + key}>
                <strong>{counts[key]}</strong>
                {title}
              </a>
            ))}
          </div>
          <div className={styles.shortcuts}>
            <a href="#reviews">
              {t('Awaiting review or on hold', 'जाँच या रोक बाकी')} · {queue.length}
            </a>
            <a href={path + '/users?filter=lapsed'}>
              {t('Expired subscriptions', 'समाप्त सदस्यताएँ')} · {counts.lapsed}
            </a>
            <a href={path + '/users?filter=paused'}>
              {t('Deactivated pharmacies', 'निष्क्रिय दुकानें')} · {counts.paused}
            </a>
          </div>
          <small>
            {t(
              'Plans and trials count each pharmacy once. Deactivated and closed pharmacies are excluded.',
              'हर दुकान का प्लान या ट्रायल एक बार गिना जाता है। निष्क्रिय और बंद दुकानें शामिल नहीं हैं।',
            )}
          </small>
          <small>
            {t('Updated', 'अपडेट')} {format(now)} IST · <a href={path}>{t('Refresh', 'फिर देखें')}</a>
          </small>
        </section>
        <nav className="row">
          <a href={path + '/users'}>{t('Registered users', 'पंजीकृत उपयोगकर्ता')}</a>
          <a href={path + '#inbox'}>
            {t('Requests', 'अनुरोध')} ({inbox.length})
          </a>
          <a href="#reviews">
            {t('Reviews', 'समीक्षा')} ({queue.length})
          </a>
          <a href="#billing">{t('Payments', 'भुगतान')}</a>
          <a href="#alerts">
            {t('Delivery failures', 'विफल संदेश')} ({failed.length})
          </a>
        </nav>
        <h2 id="inbox">
          {view === 'callbacks'
            ? t('Pending callbacks', 'बाकी कॉल')
            : t('Open requests', 'खुले अनुरोध')}
        </h2>
        {view === 'callbacks' && (
          <a href={path + '#inbox'}>{t('See all requests', 'सभी अनुरोध देखें')}</a>
        )}
        {!requests.length && (
          <p className="muted">{t('No open requests.', 'कोई खुला अनुरोध नहीं है।')}</p>
        )}
        {requests.map((c) => (
          <article key={c.id} className="panel stack">
            <div>
              <p className="eyebrow">
                {label(c.type)} · {format(c.created)} IST
              </p>
              <h3>
                {c.name} · {c.mobile}
              </h3>
              <p>
                {c.pharmacy} {c.district}
              </p>
            </div>
            <p>{c.message}</p>
            {pendingCallback(c) && /^\d{10}$/.test(c.mobile) && (
              <div className="row">
                <a className="btn" href={'tel:+91' + c.mobile}>
                  {t('Call now', 'कॉल करें')}
                </a>
                <a className="btn secondary" href={'https://wa.me/91' + c.mobile} rel="noreferrer">
                  WhatsApp
                </a>
              </div>
            )}
            {c.shopId && (
              <p className="muted">
                {t('Account', 'खाता')} · {c.shopId}
              </p>
            )}
            <form action={act} className="row">
              <input type="hidden" name="id" value={c.id} />
              {c.type === 'Delete' ? (
                <>
                  <label>
                    <input name="confirm" type="checkbox" required />{' '}
                    {t(
                      'I verified the owner’s request. Close the account, sign everyone out and schedule erasure.',
                      'मैंने मालिक का अनुरोध जाँचा है। खाता बंद करें, सभी को साइन आउट करें और डेटा हटाने की प्रक्रिया शुरू करें।',
                    )}
                  </label>
                  <button name="action" value="close" className="btn danger">
                    {t('Approve closure', 'बंद करने की स्वीकृति दें')}
                  </button>
                </>
              ) : (
                <button name="action" value="resolve" className="btn secondary">
                  {t('Mark resolved', 'हल हुआ')}
                </button>
              )}
            </form>
          </article>
        ))}
        <h2 id="reviews">{t('Store reviews and holds', 'दुकान समीक्षा और रोक')}</h2>
        <p className="muted">
          {t(
            'Check identity documents before approving. The owner publishes separately.',
            'स्वीकृति से पहले पहचान दस्तावेज़ जाँचें। मालिक अलग से प्रकाशित करेंगे।',
          )}
        </p>
        <div className="grid2">{queue.map(shopControl)}</div>
        <details className="panel">
          <summary>
            {t('Approved stores', 'स्वीकृत दुकानें')} ({reviews.length - queue.length})
          </summary>
          <div className="grid2">
            {reviews.filter((s) => s.approved && !s.held).map(shopControl)}
          </div>
        </details>
        <h2 id="billing">{t('Payment reviews', 'भुगतान समीक्षा')}</h2>
        {!payments.length && (
          <p className="muted">{t('No payments to review.', 'समीक्षा के लिए कोई भुगतान नहीं।')}</p>
        )}
        {payments.map((order) => (
          <details key={order.id} className="panel">
            <summary>
              {order.tier} · ₹{(order.amount / 100).toLocaleString('en-IN')} · {order.id} ·{' '}
              {label(order.state)}
            </summary>
            <div className="stack">
              <p>
                {format(order.created)} IST · {order.shopId} · {order.payment || '—'} ·{' '}
                {order.policy}
              </p>
              {order.refundState && (
                <p>
                  {t('Refund', 'रिफ़ंड')} · {label(order.refundState)}
                </p>
              )}
              {order.payment && refundEligibility(order) !== 'unavailable' && (
                <form className="row" action={act}>
                  <input name="id" type="hidden" value={order.id} />
                  <label>
                    <input name="confirm" type="checkbox" required />{' '}
                    {refundEligibility(order) === 'first-term'
                      ? t(
                          'I verified a first-term request within the policy window.',
                          'मैंने निर्धारित अवधि में पहले साल के अनुरोध की पुष्टि की है।',
                        )
                      : t(
                          'I verified an exception for this payment, including the duplicate or delayed charge evidence.',
                          'मैंने इस भुगतान के अपवाद और दोहरे या विलंबित भुगतान के प्रमाण जाँचे हैं।',
                        )}
                  </label>
                  <button name="action" value="refund" className="btn danger">
                    {local
                      ? t('Simulate full refund', 'पूर्ण रिफ़ंड परीक्षण')
                      : t('Request full refund', 'पूर्ण रिफ़ंड माँगें')}
                  </button>
                </form>
              )}
            </div>
          </details>
        ))}
        <h2 id="alerts">{t('Notification failures', 'विफल सूचनाएँ')}</h2>
        {!failed.length && (
          <p className="muted">{t('No delivery failures.', 'कोई संदेश विफल नहीं हुआ।')}</p>
        )}
        {failed.map(({ key, value: v }) => (
          <p className="panel" key={key}>
            {v.shopId} · {label(v.channel)} · {label(v.kind)} · {t('Attempts', 'प्रयास')}{' '}
            {v.attempts}/3
          </p>
        ))}
      </div>
    </main>
  )
}
