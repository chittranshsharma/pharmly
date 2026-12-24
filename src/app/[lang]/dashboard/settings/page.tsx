import { assertOrigin, inviteStaff, removeStaff, requireAccount, staff, throttle } from '@/lib/auth'
import { redirect } from 'next/navigation'
import { getShop, updateShop } from '@/lib/shops'
import { write } from '@/lib/db'
import type { Case } from '@/lib/cases'
import { randomUUID } from 'node:crypto'
import type { Route } from '@/lib/web'
import Link from 'next/link'
export default async function Settings({
  params,
  searchParams,
}: Route & { searchParams: Promise<{ result?: string }> }) {
  const lang = (await params).lang === 'hi' ? 'hi' : 'en',
    base = '/' + lang + '/dashboard',
    t = (en: string, hi: string) => (lang === 'hi' ? hi : en)
  const { result } = await searchParams
  const a = await requireAccount(lang)
  if (a.role !== 'owner') redirect(base)
  const s = await getShop(a.shopId),
    team = await staff(a)
  async function handle(data: FormData) {
    'use server'
    await assertOrigin()
    const account = await requireAccount(lang)
    if (account.role !== 'owner') redirect(base)
    const action = data.get('task'),
      mobile = String(data.get('mobile') || '')
    const back = base + '/settings?result='
    let res = 'ok'
    if (!(await throttle('prefs:' + account.id, 20, 600000))) redirect(back + 'error')
    if (action === 'invite') {
      if (!(await inviteStaff(account, mobile))) res = 'error'
    } else if (action === 'remove') await removeStaff(account, mobile)
    else if (action === 'settings') {
      const low = Number(data.get('low'))
      await updateShop(account.shopId, (x) => ({
        ...x,
        lang,
        reminders: x.tier !== 'Basic' && data.has('reminders'),
        low: x.tier === 'Premium' && Number.isInteger(low) && low >= 0 && low <= 10000 ? low : x.low,
      }))
    } else if (action === 'case') {
      const shop = await getShop(account.shopId)
      const id = randomUUID(),
        type = String(data.get('type')),
        message = String(data.get('message') || '').trim()
      if (
        !['Refund', 'Correction', 'Grievance', 'Support', 'Delete'].includes(type) ||
        message.length < 2 ||
        message.length > 600 ||
        (type === 'Delete' && message !== 'DELETE') ||
        !(await throttle('cases:' + account.id, 4, 600000))
      )
        redirect(back + 'error')
      if (type === 'Delete') await updateShop(shop.id, (x) => ({ ...x, held: true, published: false }))
      await write('case:' + id, {
        id,
        shopId: shop.id,
        mobile: account.mobile,
        name: account.name,
        pharmacy: shop.profile.name,
        district: shop.profile.district,
        message,
        type,
        created: new Date().getTime(),
        state: 'open',
      } satisfies Case)
      res = 'sent'
    } else res = 'error'
    redirect(back + res)
  }
  return (
    <div className="stack">
      <h1>{t('Settings', 'सेटिंग्स')}</h1>
      {result && (
        <p role="status" className={result === 'error' ? 'error' : 'notice'}>
          {result === 'error'
            ? t(
                'Check your details. Staff must use a new number. Please try again later.',
                'विवरण जाँचें। कर्मचारी का नंबर नया होना चाहिए।',
              )
            : result === 'sent'
              ? t('Request recorded for review.', 'अनुरोध दर्ज हो गया।')
              : t('Changes saved.', 'बदलाव सहेजे गए।')}
        </p>
      )}
      <form className="stack panel" action={handle}>
        <h2>{t('Reminders', 'रिमाइंडर')}</h2>
        <label>
          <input
            disabled={s.tier === 'Basic'}
            type="checkbox"
            name="reminders"
            defaultChecked={s.reminders && s.tier !== 'Basic'}
          />{' '}
          {t(
            'Send me stock and renewal reminders by WhatsApp and email in English.',
            'WhatsApp और ईमेल से स्टॉक और रिन्यूअल की सूचना हिंदी में भेजें।',
          )}
        </label>
        <small>
          {t(
            'Standard and Premium only. Verification codes are separate.',
            'केवल स्टैंडर्ड और प्रीमियम। सत्यापन कोड अलग हैं।',
          )}
        </small>
        {s.tier === 'Premium' && (
          <label className="field">
            {t('Low stock threshold', 'कम स्टॉक सीमा')}
            <input name="low" type="number" min="0" max="10000" defaultValue={s.low} />
          </label>
        )}
        <button className="btn" name="task" value="settings">
          {t('Save preferences', 'सेटिंग्स सहेजें')}
        </button>
      </form>
      <section className="panel stack">
        <h2>{t('Staff access', 'कर्मचारी खाते')}</h2>
        {s.tier === 'Premium' ? (
          <>
            <p>
              {t(
                'Reserve up to five mobile numbers. Staff register using their own number and OTP to manage stock. No message is sent by this form.',
                'पाँच नंबर तक जोड़ें। कर्मचारी अपने नंबर और OTP से रजिस्टर करके स्टॉक सँभाल सकते हैं। यह फ़ॉर्म संदेश नहीं भेजता।',
              )}
            </p>
            <form className="row" action={handle}>
              <label className="field">
                {t('Staff mobile', 'मोबाइल')}
                <input type="tel" name="mobile" required pattern="[6-9][0-9]{9}" />
              </label>
              <button className="btn" name="task" value="invite">
                {t('Add staff', 'कर्मचारी जोड़ें')}
              </button>
            </form>
          </>
        ) : (
          <Link className="eyebrow" href={base + '/plan'}>
            {t('Available with Premium', 'प्रीमियम के साथ उपलब्ध')}
          </Link>
        )}
        {team.map((m) => (
          <form action={handle} key={m.mobile} className="row">
            {m.mobile} {m.accepted ? t('Active', 'सक्रिय') : t('Pending', 'लंबित')}
            <input type="hidden" name="mobile" value={m.mobile} />
            <button name="task" value="remove" className="btn secondary">
              {t('Remove', 'हटाएँ')}
            </button>
          </form>
        ))}
      </section>
      <form className="stack panel" action={handle}>
        <h2>{t('Account & support', 'खाता और सहायता')}</h2>
        <div>
          {a.name} • {a.mobile}
        </div>
        <a className="eyebrow" download href={base + '/settings/export'}>
          {t('Download account summary', 'खाते का सारांश डाउनलोड करें')}
        </a>
        <label className="field">
          {t('Request', 'अनुरोध')}
          <select name="type">
            {['Support', 'Correction', 'Grievance', 'Refund', 'Delete'].map((c, i) => (
              <option key={c} value={c}>
                {lang === 'hi' ? ['सहायता', 'सुधार', 'शिकायत', 'रिफ़ंड', 'खाता बंद करें'][i] : c}
              </option>
            ))}
          </select>
        </label>
        <label className="field">
          {t(
            'Message. For closure, select Delete and enter DELETE. Your shop will be immediately hidden pending review.',
            'संदेश। खाता हटाने के लिए बंद करने का विकल्प चुनें और DELETE लिखें। दुकान तुरंत छिप जाएगी।',
          )}
          <textarea required name="message" minLength={2} maxLength={600} />
        </label>
        <button className="btn secondary" name="task" value="case">
          {t('Submit request', 'अनुरोध भेजें')}
        </button>
      </form>
    </div>
  )
}
