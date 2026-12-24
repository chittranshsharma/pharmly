'use client'
import Link from 'next/link'
import { startTransition, useActionState, useState, type ChangeEvent } from 'react'
import type { Profile } from '@/lib/model'
import { districts } from '@/lib/districts'
import { saveProfile } from './actions'
export default function Form({
  expected,
  lang,
  slug,
  profile: p,
  paid,
  live,
  suggestion,
}: {
  expected: string
  lang: string
  slug: string
  profile: Profile
  paid: boolean
  live: boolean
  suggestion?: boolean
}) {
  const t = (a: string, b: string) => (lang === 'hi' ? b : a)
  const [shortName, setShortName] = useState(slug)
  const [edited, setEdited] = useState(Boolean(slug))
  const [processing, setProcessing] = useState(0)
  async function compress(e: ChangeEvent<HTMLInputElement>) {
    const input = e.currentTarget
    const file = input.files?.[0]
    input.setCustomValidity('')
    if (!file || file.size <= 1800000) return
    setProcessing((n) => n + 1)
    try {
      if (file.size > 5000000 || !['image/jpeg', 'image/png'].includes(file.type)) throw Error()
      const bitmap = await createImageBitmap(file, { resizeWidth: 600, resizeQuality: 'high' })
      if (bitmap.height > 3000) {
        bitmap.close()
        throw Error()
      }
      const canvas = document.createElement('canvas')
      canvas.width = bitmap.width
      canvas.height = bitmap.height
      canvas.getContext('2d')!.drawImage(bitmap, 0, 0)
      bitmap.close()
      const blob = await new Promise<Blob | null>((r) => canvas.toBlob(r, 'image/jpeg', 0.9))
      if (!blob || blob.size > 1800000) throw Error()
      if (input.files?.[0] !== file) return
      const dt = new DataTransfer()
      dt.items.add(new File([blob], 'profile.jpg', { type: 'image/jpeg' }))
      input.files = dt.files
    } catch {
      if (input.files?.[0] === file) {
        input.setCustomValidity(
          t('Choose a smaller JPG or PNG, up to 5 MB.', 'छोटी JPG या PNG फ़ाइल चुनें।'),
        )
        input.reportValidity()
      }
    } finally {
      setProcessing((n) => n - 1)
    }
  }
  const [rows, set] = useState(p.licences.map((l, i) => ({ ...l, key: String(i) })))
  const [result, action, busy] = useActionState<{ error?: string; saved?: boolean }, FormData>(
    saveProfile.bind(null, lang, expected),
    {},
  )
  const field = (key: keyof Profile, label: string, required = true, type = 'text') => (
    <label className="field">
      {label}
      <input
        name={key}
        type={type}
        defaultValue={String(p[key])}
        onChange={
          key === 'name' && !slug && !edited
            ? (e) => {
                const proposed = e.currentTarget.value
                  .toLowerCase()
                  .replace(/[^a-z0-9]+/g, '-')
                  .slice(0, 40)
                  .replace(/^-|-$/g, '')
                setShortName(proposed)
              }
            : undefined
        }
        onBlur={
          key === 'name' && !slug && !edited
            ? (e) => {
                if (e.target.value.trim() && (shortName.length < 3 || shortName === 'sample')) {
                  setShortName('medical-store-' + crypto.randomUUID().slice(0, 8))
                }
              }
            : undefined
        }
        required={required}
        maxLength={type === 'tel' ? 10 : 160}
        pattern={type === 'tel' ? '[6-9][0-9]{9}' : undefined}
      />
    </label>
  )
  return (
    <form
      className="stack"
      key={slug}
      action={action}
      onSubmit={(event) => {
        event.preventDefault()
        // Keep typed fields and the selected photo if the server asks for a correction.
        const data = new FormData(event.currentTarget)
        startTransition(() => action(data))
      }}
    >
      <section className="panel stack">
        <h2>{t('Pharmacy profile', 'दुकान की जानकारी')}</h2>
        <div className="grid2">
          {field('name', t('Pharmacy name', 'दुकान का नाम'))}
          <label className="field">
            {t('Your website link', 'आपकी वेबसाइट का लिंक')}
            <input
              name="slug"
              required
              pattern="[a-z0-9][a-z0-9\-]{2,39}"
              placeholder="your-pharmacy"
              autoCapitalize="none"
              maxLength={40}
              value={slug || shortName}
              onChange={(e) => {
                setEdited(true)
                setShortName(e.target.value.toLowerCase().replace(/\s+/g, '-'))
              }}
              title={t(
                'Use 3 to 40 English letters, numbers or hyphens.',
                '3 से 40 अंग्रेज़ी अक्षर, अंक या हाइफ़न डालें।',
              )}
              readOnly={!!slug}
            />
            <small className="muted">
              /{lang}/store/{slug || shortName || 'your-pharmacy'}
              {!slug && (
                <>
                  <br />
                  {t(
                    'Check the spelling before saving. This link is permanent. Use English letters, numbers or hyphens.',
                    'अंग्रेज़ी अक्षर, अंक या हाइफ़न डालें। सेव करने से पहले जाँच लें। लिंक बाद में नहीं बदलेगा।',
                  )}
                </>
              )}
            </small>
          </label>
          {field(
            'phone',
            t('Mobile number for customers (10 digits)', 'ग्राहकों के लिए मोबाइल नंबर (10 अंक)'),
            true,
            'tel',
          )}
          <label className="field">
            {t('District', 'ज़िला')}
            <select name="district" defaultValue={p.district} required>
              <option value="">{t('Select district', 'ज़िला चुनें')}</option>
              {districts.map((v) => (
                <option key={v}>{v}</option>
              ))}
            </select>
          </label>
          {field('address', t('Shop address as shown on your licence', 'लाइसेंस पर दर्ज दुकान का पता'))}
          {field('holder', t('Licence holder', 'लाइसेंस धारक'))}
          {paid &&
            field('whatsapp', t('Public WhatsApp (optional)', 'WhatsApp (वैकल्पिक)'), false, 'tel')}
          {paid && (
            <label className="field">
              {t('Store logo (optional)', 'लोगो (वैकल्पिक)')}
              <input type="file" name="logo" onChange={compress} accept="image/jpeg,image/png" />
            </label>
          )}
        </div>
        {suggestion !== undefined && (
          <p className="notice">
            {t('WhatsApp selection for review', 'WhatsApp चयन')} —{' '}
            {suggestion ? t('Hospital', 'अस्पताल') : t('Retail', 'रिटेल')}
          </p>
        )}
        <label>
          <input name="hospital" type="checkbox" defaultChecked={p.hospital} />{' '}
          {t(
            'Hospital pharmacy. Display purchase and selling prices publicly when both are available.',
            'अस्पताल की फ़ार्मेसी। दोनों कीमतें मौजूद होने पर खरीद और बिक्री मूल्य सार्वजनिक करें।',
          )}
        </label>
      </section>
      <section className="panel stack">
        <h2>{t('Drug licences', 'दवा लाइसेंस')}</h2>
        {rows.map((row, i) => (
          <div className="row" key={row.key}>
            <label className="field" style={{ width: 105 }}>
              {t('Form', 'फ़ॉर्म')}
              <input name="form" required defaultValue={row.form} />
            </label>
            <label className="field" style={{ flex: '1 1 175px' }}>
              {t('Licence number', 'लाइसेंस नंबर')}
              <input name="number" required defaultValue={row.number} />
            </label>
            <label className="field">
              {t('Valid until', 'मान्य तिथि')}
              <input name="expiry" type="date" required defaultValue={row.expiry} />
            </label>
            {i > 0 && (
              <button
                className="btn secondary"
                type="button"
                onClick={() => set(rows.filter((x) => x.key !== row.key))}
              >
                {t('Remove', 'हटाएँ')}
              </button>
            )}
          </div>
        ))}
        {rows.length < 12 && (
          <button
            className="btn secondary"
            type="button"
            onClick={() =>
              set([...rows, { key: crypto.randomUUID(), form: '', number: '', expiry: '' }])
            }
          >
            + {t('Add licence', 'लाइसेंस जोड़ें')}
          </button>
        )}
      </section>
      <section className="panel stack">
        <h2>{t('Registered pharmacist', 'पंजीकृत फ़ार्मासिस्ट')}</h2>
        <div className="grid2">
          {field('pharmacist', t('Pharmacist name', 'फ़ार्मासिस्ट का नाम'))}
          {field('registration', t('Registration number', 'रजिस्ट्रेशन नंबर'))}
          {field('council', t('Pharmacy council', 'फ़ार्मेसी काउंसिल'))}
          {field('qualification', t('Qualification (optional)', 'योग्यता (वैकल्पिक)'), false)}
          <label className="field">
            {t('Pharmacist photo (JPG or PNG, up to 5 MB)', 'फ़ोटो (JPG या PNG, 5 MB)')}
            <input
              name="photo"
              type="file"
              onChange={compress}
              accept="image/jpeg,image/png"
              required={!p.photo}
            />
            {p.photo && (
              <small>
                {t('Leave blank to keep current photo', 'वर्तमान फ़ोटो रखने के लिए खाली छोड़ें')}
              </small>
            )}
          </label>
        </div>
        <label>
          <input required type="checkbox" name="consent" />{' '}
          {t(
            'I am authorised to publish these details and the pharmacist’s photo.',
            'मुझे इन विवरणों और फ़ोटो को प्रकाशित करने की अनुमति है।',
          )}
        </label>
        {live && (
          <label className="notice">
            <input type="checkbox" required />{' '}
            {t(
              'I understand that saving will pause my public site until review and republication.',
              'मैं समझता हूँ कि बदलाव के बाद समीक्षा और दोबारा प्रकाशन तक साइट बंद रहेगी।',
            )}
          </label>
        )}
        {result.error && (
          <p role="alert" className="error">
            {result.error}
          </p>
        )}
        {result.saved && (
          <div className="notice stack" role="status">
            <p>
              {t(
                'Details saved. Check the review status above before publishing.',
                'जानकारी सेव हो गई। वेबसाइट दिखाने से पहले ऊपर जाँच की स्थिति देखें।',
              )}
            </p>
            <Link className="btn" href={'/' + lang + '/dashboard/stock'}>
              {t('Next, add medicines', 'अब दवाएँ जोड़ें')}
            </Link>
          </div>
        )}
        <button className="btn" disabled={busy || processing > 0}>
          {busy ? t('Saving…', 'सहेज रहे हैं…') : t('Save store details', 'विवरण सहेजें')}
        </button>
      </section>
    </form>
  )
}
