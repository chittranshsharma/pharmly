'use client'
import { useState } from 'react'
import { Phone, ChevronDown } from 'lucide-react'
import type { UserRow } from './page'
import Manage from './Manage'
import s from './users.module.css'

export default function Directory({
  rows,
  lang,
  initial,
}: {
  initial?: string
  rows: UserRow[]
  lang: string
}) {
  const t = (a: string, b: string) => (lang === 'hi' ? b : a)
  const [query, search] = useState(''),
    [filter, select] = useState(
      initial && ['subscribed', 'ongoing', 'ended', 'soon', 'paused', 'lapsed'].includes(initial)
        ? initial
        : 'all',
    ),
    [limit, show] = useState(20)
  const fmt = new Intl.DateTimeFormat(lang === 'hi' ? 'hi-IN' : 'en-IN', {
    dateStyle: 'medium',
    timeStyle: 'short',
    timeZone: 'Asia/Kolkata',
  })
  const labels: Record<string, string> = {
    subscribed: t('Active subscriptions', 'सक्रिय सदस्यताएँ'),
    ongoing: t('Ongoing trials', 'जारी ट्रायल'),
    ended: t('Expired trials', 'समाप्त ट्रायल'),
    soon: t('Trials ending within 3 days', '3 दिन में खत्म होने वाले ट्रायल'),
    paused: t('Deactivated pharmacies', 'निष्क्रिय दुकानें'),
    lapsed: t('Expired subscriptions', 'समाप्त सदस्यताएँ'),
    owner: t('Owner', 'मालिक'),
    staff: t('Staff', 'कर्मचारी'),
    ops: t('Admin', 'एडमिन'),
    setup: t('Setup incomplete', 'जानकारी अधूरी'),
    pending: t('Awaiting review', 'जाँच बाकी'),
    held: t('On hold', 'रोक लगी है'),
    closed: t('Closed', 'बंद'),
    live: t('Published', 'प्रकाशित'),
    approved: t('Approved', 'स्वीकृत'),
    trial: t('Active trial', 'ट्रायल जारी'),
    expired: t('Expired', 'समाप्त'),
    plan: t('Active plan', 'प्लान चालू'),
    all: t('All users', 'सभी'),
  }
  function plan(u: UserRow) {
    const p = u.store
    return !p
      ? ''
      : p.closed
        ? 'closed'
        : p.ownerPaused
          ? 'paused'
          : p.expired
            ? 'expired'
            : p.trial
              ? 'trial'
              : 'plan'
  }
  const q = query.trim().toLowerCase()
  const found = rows.filter((u) => {
    const p = u.store
    if (['subscribed', 'ongoing', 'ended', 'soon', 'paused', 'lapsed'].includes(filter)) {
      if (u.role !== 'owner' || !(filter === 'soon' ? p?.soon : p?.segment === filter)) return false
    } else if (filter !== 'all' && filter !== p?.state && filter !== plan(u) && filter !== u.role)
      return false
    return (
      !q ||
      [u.name, u.mobile, p?.name, p?.district, p?.slug, p?.phone, p?.tier].some((v) =>
        v?.toLowerCase().includes(q),
      ) ||
      (/^[+\d\s-]+$/.test(q) && ('91' + u.mobile).includes(q.replace(/\D/g, '')))
    )
  })
  return (
    <>
      <div className={s.tools}>
        <label className="field">
          {t('Find a user', 'उपयोगकर्ता खोजें')}
          <input
            type="search"
            placeholder={t('Name, mobile, pharmacy or district', 'नाम, मोबाइल, दुकान या ज़िला')}
            value={query}
            onChange={(e) => {
              search(e.target.value)
              show(20)
            }}
          />
        </label>
        <label className="field">
          {t('Filter by status or role', 'स्थिति या भूमिका')}
          <select
            value={filter}
            onChange={(e) => {
              select(e.target.value)
              show(20)
            }}
          >
            {[
              'all',
              'subscribed',
              'ongoing',
              'ended',
              'soon',
              'paused',
              'lapsed',
              'trial',
              'plan',
              'expired',
              'setup',
              'pending',
              'approved',
              'live',
              'held',
              'closed',
              'owner',
              'staff',
              'ops',
            ].map((k) => (
              <option key={k} value={k}>
                {labels[k]}
              </option>
            ))}
          </select>
        </label>
      </div>
      <div className="row">
        <span role="status">
          {found.length} / {rows.length} {t('users · Newest first', 'उपयोगकर्ता · सबसे नए पहले')}
        </span>
        {(query || filter !== 'all') && (
          <button
            className="btn secondary"
            onClick={() => {
              search('')
              select('all')
              show(20)
            }}
          >
            {t('Clear', 'हटाएँ')}
          </button>
        )}
      </div>
      <div className="grid2">
        {found.slice(0, limit).map((u) => {
          const p = u.store
          return (
            <article className={'panel ' + s.card} key={u.id}>
              <div className="row">
                <h2>{u.name}</h2>
                <small>{labels[u.role]}</small>
              </div>
              <a className={s.phone} href={'tel:+91' + u.mobile}>
                <Phone size={16} /> +91 {u.mobile.slice(0, 5)} {u.mobile.slice(5)}
              </a>
              {p ? (
                <>
                  <strong>{p.name || t('Pharmacy not added', 'दुकान नहीं जोड़ी गई')}</strong>
                  <p>
                    <b>
                      {p.closed
                        ? labels.closed
                        : p.disabled
                          ? t('Deactivated', 'खाता बंद')
                          : p.ownerPaused
                            ? t('Owner deactivated', 'मालिक का खाता बंद')
                            : t('Active account', 'खाता चालू')}
                    </b>
                  </p>
                  <p>{[p.district, labels[p.state]].filter(Boolean).join(' · ')}</p>
                  <div className={s.plan} data-ended={p.expired || p.closed}>
                    <b>
                      {p.tier} ·{' '}
                      {p.expired && p.trial ? t('Trial expired', 'ट्रायल समाप्त') : labels[plan(u)]}
                    </b>
                    {!p.closed && (
                      <div>
                        {p.expired ? t('Ended', 'समाप्त') : t('Ends', 'अंतिम तारीख')}{' '}
                        {fmt.format(p.until)} IST
                      </div>
                    )}
                  </div>
                </>
              ) : (
                <p>
                  {u.role === 'ops'
                    ? t('No pharmacy plan applies', 'प्लान लागू नहीं')
                    : t('No linked pharmacy', 'दुकान नहीं जुड़ी')}
                </p>
              )}
              <details>
                <summary>
                  {t('View details', 'विवरण देखें')}
                  <ChevronDown size={19} />
                </summary>
                {[
                  [t('Registered', 'पंजीकरण'), fmt.format(u.joined) + ' IST'],
                  [t('Address', 'पता'), p?.address],
                  [t('Shop phone', 'दुकान का नंबर'), p?.phone],
                  [t('Pharmacist', 'फ़ार्मासिस्ट'), p?.pharmacist],
                  [t('Licences', 'लाइसेंस'), p?.licences.join(', ')],
                  [t('Website', 'वेबसाइट'), p?.slug && '/' + lang + '/store/' + p.slug],
                ].map(
                  ([key, v]) =>
                    v && (
                      <p key={key}>
                        <b>{key}</b> {v}
                      </p>
                    ),
                )}
                {p?.review && (
                  <a className="btn" href={'/' + lang + '/ops#shop-' + p.review}>
                    {t('Review pharmacy', 'दुकान की जाँच करें')}
                  </a>
                )}
              </details>
              {p && !p.closed && u.role !== 'ops' && <Manage user={u} lang={lang} />}
            </article>
          )
        })}
      </div>
      {found.length === 0 && <p>{t('No matching users.', 'कोई उपयोगकर्ता नहीं मिला।')}</p>}
      {found.length > limit && (
        <button className="btn secondary" onClick={() => show(limit + 20)}>
          {t('Show more', 'और देखें')}
        </button>
      )}
    </>
  )
}
