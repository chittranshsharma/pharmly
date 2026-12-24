import { identity } from '@/lib/cases'
import { ownerShop } from '@/lib/storeOwner'
import type { Route } from '@/lib/web'
import { local, read } from '@/lib/db'
import { status } from '@/lib/model'
import { togglePublished } from './actions'
import Link from 'next/link'
import Form from './Form'
export default async function Page({ params }: Route) {
  const now = new Date().getTime()
  const { lang } = await params,
    s = await ownerShop(lang),
    state = status(s),
    t = (a: string, b: string) => (lang === 'hi' ? b : a)
  const suggestion = await read<boolean>('hospital:' + s.id)
  return (
    <div className="stack">
      <h1>{t('Store details', 'दुकान का विवरण')}</h1>
      <section className="panel stack">
        <strong>
          {state === 'live'
            ? t('Published', 'प्रकाशित')
            : state === 'held'
              ? t(
                  'On hold. Check your licence dates or contact support.',
                  'रुका हुआ। लाइसेंस जाँचें या सहायता लें।',
                )
              : s.until <= now
                ? t('Please renew your plan', 'प्लान रिन्यू करें')
                : s.approved
                  ? t('Ready for your approval', 'प्रकाशन के लिए तैयार')
                  : s.slug
                    ? t('Awaiting profile review', 'समीक्षा बाकी')
                    : t('Add your public details', 'सार्वजनिक विवरण जोड़ें')}
        </strong>
        <p className="muted">
          {local
            ? t(
                'Local simulation. Use fictional details only. Profile review is simulated.',
                'स्थानीय टेस्ट। केवल काल्पनिक जानकारी दें।',
              )
            : t(
                'Profile changes require a review before you publish.',
                'प्रकाशन से पहले प्रोफ़ाइल बदलाव की समीक्षा होगी।',
              )}
        </p>
        {s.slug && (
          <div className="row">
            <Link className="btn secondary" href={'/' + lang + '/dashboard/preview'}>
              {t('Preview', 'पूर्वावलोकन')}
            </Link>
            {state === 'live' && (
              <Link className="btn secondary" href={'/' + lang + '/store/' + s.slug}>
                {t('Open store', 'दुकान खोलें')}
              </Link>
            )}
            {(s.published || (s.approved && s.until > now && state !== 'held')) && (
              <form action={togglePublished.bind(null, lang, s.slug, !s.published, identity(s))}>
                <button className="btn">
                  {s.published ? t('Unpublish', 'प्रकाशन रोकें') : t('Publish website', 'प्रकाशित करें')}
                </button>
              </form>
            )}
          </div>
        )}
      </section>
      <Form
        expected={identity(s)}
        lang={lang}
        slug={s.slug}
        live={state === 'live'}
        profile={s.profile}
        paid={s.tier !== 'Basic'}
        suggestion={suggestion ?? undefined}
      />
    </div>
  )
}
