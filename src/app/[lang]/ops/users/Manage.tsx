'use client'
import { useState, useActionState } from 'react'
import type { UserRow } from './page'
import { manage } from './actions'
import styles from './users.module.css'
export default function Manage({ user, lang }: { user: UserRow; lang: string }) {
  const p = user.store!
  const t = (en: string, hi: string) => (lang === 'hi' ? hi : en)
  const [choice, set] = useState({ version: p.version, value: '' })
  const action = choice.version === p.version ? choice.value : ''
  const [result, submit, busy] = useActionState(manage.bind(null, lang), '')
  return (
    <details className={styles.manage}>
      <summary>{t('Manage account', 'खाता सँभालें')} +</summary>
      <form action={submit} key={p.version} className="stack">
        <input type="hidden" name="mobile" value={user.mobile} />
        <input type="hidden" name="id" value={user.id} />
        <input type="hidden" name="version" value={p.version} />
        <label className="field">
          {t('Choose action', 'क्या बदलना है?')}
          <select
            name="action"
            required
            value={action}
            onChange={(e) => set({ version: p.version, value: e.target.value })}
          >
            <option value="">{t('Select…', 'चुनें…')}</option>
            <option value="plan">{t('Change plan', 'प्लान बदलें')}</option>
            {p.trial && <option value="extend">{t('Extend trial', 'ट्रायल बढ़ाएँ')}</option>}
            {(p.trial || p.expired) && (
              <option value="grant">{t('Grant one year', 'एक साल का प्लान दें')}</option>
            )}
            {p.disabled ? (
              <option value="enable">{t('Activate account', 'खाता चालू करें')}</option>
            ) : (
              <option value="disable">{t('Deactivate account', 'खाता बंद करें')}</option>
            )}
          </select>
        </label>
        {action && (
          <div key={action} className="stack">
            {(action === 'plan' || action === 'grant') && (
              <label className="field">
                {t('Pharmacy plan', 'दुकान का प्लान')}
                <select name="tier" required defaultValue="">
                  <option value="">{t('Choose plan', 'प्लान चुनें')}</option>
                  {['Basic', 'Standard', 'Premium'].map((k) => (
                    <option key={k} disabled={action === 'plan' && p.tier === k}>
                      {k}
                    </option>
                  ))}
                </select>
              </label>
            )}
            {action === 'extend' && (
              <label className="field">
                {t('Extra days (1–365)', 'अतिरिक्त दिन (1–365)')}
                <input
                  type="number"
                  inputMode="numeric"
                  min="1"
                  max="365"
                  defaultValue="7"
                  required
                  name="days"
                />
              </label>
            )}
            <p>
              {action === 'plan'
                ? t(
                    'Changes the whole pharmacy’s plan. Trial status and end date stay the same.',
                    'पूरी दुकान का प्लान बदलेगा। ट्रायल और तारीख वही रहेंगे।',
                  )
                : action === 'grant'
                  ? t(
                      'Starts 365 days now for this pharmacy. Ends any trial. No payment is collected.',
                      'आज से 365 दिन। ट्रायल खत्म होगा। कोई भुगतान नहीं लिया जाएगा।',
                    )
                  : action === 'extend'
                    ? t(
                        'Adds days to the trial end date, or from today if expired.',
                        'दिन ट्रायल की आखिरी तारीख से जुड़ेंगे। खत्म हुआ है तो आज से।',
                      )
                    : action === 'enable'
                      ? t(
                          'Restores access without changing expiry or review status.',
                          'खाता फिर चालू होगा। तारीख और समीक्षा नहीं बदलेंगी।',
                        )
                      : user.role === 'owner'
                        ? t(
                            'Signs out the owner and staff and hides the pharmacy. Data is kept.',
                            'मालिक और स्टाफ लॉग आउट होंगे और दुकान छिप जाएगी। डेटा सुरक्षित रहेगा।',
                          )
                        : t('Blocks this staff login only.', 'केवल इस कर्मचारी का लॉगिन बंद होगा।')}
            </p>
            <label>
              <input type="checkbox" name="confirm" required /> {t('Confirm for', 'पुष्टि करें')}{' '}
              {user.name} ({user.mobile})
            </label>
            <button className={'btn ' + (action === 'disable' ? 'danger' : '')} disabled={busy}>
              {busy ? t('Saving…', 'सेव हो रहा है…') : t('Save changes', 'बदलाव सेव करें')}
            </button>
          </div>
        )}
        {result === 'saved' && !action && (
          <p role="status">{t('Changes saved.', 'बदलाव सेव हो गए।')}</p>
        )}
        {result && result !== 'saved' && (
          <p role="alert">
            {result === 'limits'
              ? t(
                  'Check medicine count, design and staff seats before switching.',
                  'दवाओं की संख्या, डिज़ाइन और स्टाफ जाँचें।',
                )
              : t(
                  'Could not save. Refresh and check the current details.',
                  'सेव नहीं हुआ। पेज रिफ्रेश करके जानकारी जाँचें।',
                )}
          </p>
        )}
      </form>
    </details>
  )
}
