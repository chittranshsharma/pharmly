import { support, supportNumber } from '@/lib/web'
import { assertOrigin, throttle } from '@/lib/auth'
import { write, local } from '@/lib/db'
import { randomUUID } from 'node:crypto'
import { headers } from 'next/headers'
import { redirect } from 'next/navigation'
import { districts } from '@/lib/districts'
import type { Case } from '@/lib/cases'
export default function Callback({ lang }: { lang: string }) {
  const h = lang === 'hi'
  async function lead(data: FormData) {
    'use server'
    await assertOrigin()
    const val = (key: string) => String(data.get(key) || '').trim()
    const name = val('name'),
      mobile = val('mobile'),
      pharmacy = val('pharmacy'),
      district = val('district'),
      message = val('message'),
      dest = '/' + lang + '/contact?result='
    const ip = (await headers()).get('x-real-ip') || 'unknown'
    if (
      !name ||
      name.length > 100 ||
      pharmacy.length > 100 ||
      message.length > 500 ||
      (district && !districts.includes(district)) ||
      !/^([6-9]\d{9})$/.test(mobile) ||
      !data.has('consent') ||
      !(await throttle('lead-ip:' + ip, 12, 600000)) ||
      !(await throttle('lead:' + mobile, 1, 120000))
    )
      redirect(dest + 'error')
    const id = randomUUID()
    await write('case:' + id, {
      id,
      name,
      mobile,
      pharmacy,
      district,
      message,
      type: 'Callback',
      created: Date.now(),
      state: 'open',
    } satisfies Case)
    redirect(dest + 'ok')
  }
  return (
    <section className="wrap block split" id="contact">
      <div>
        <p className="eyebrow">{h ? 'संपर्क करें' : 'Talk to Sunniva AI'}</p>
        <h2>{h ? 'शुरू करने में मदद चाहिए?' : 'Need a hand getting started?'}</h2>
        <p className="muted">
          {h
            ? 'अपनी दुकान और स्टॉक फ़ाइल के बारे में बताएँ।'
            : 'Stock file ready hai? Tell us what you use at the counter. We can help you choose a plan and prepare your first upload.'}
        </p>
        <div className="stack" style={{ marginTop: 24 }}>
          <a className="eyebrow" href={'mailto:' + support}>
            {support}
          </a>
          {supportNumber && (
            <div className="row">
              <a href={'tel:+' + supportNumber}>+{supportNumber}</a>
              <a
                className="btn secondary"
                href={
                  'https://wa.me/' +
                  supportNumber +
                  '?text=' +
                  encodeURIComponent(h ? 'Pharmly की जानकारी चाहिए' : 'I’d like to set up Pharmly')
                }
              >
                WhatsApp
              </a>
            </div>
          )}
        </div>
      </div>
      <form action={lead} className="panel stack">
        <h3>{h ? 'कॉल का अनुरोध' : 'Request a callback'}</h3>
        <div className="grid2">
          <label className="field">
            {h ? 'नाम' : 'Your name'}
            <input name="name" required maxLength={100} />
          </label>
          <label className="field">
            {h ? 'मोबाइल' : 'Mobile number'}
            <input type="tel" name="mobile" required pattern="[6-9][0-9]{9}" maxLength={10} />
          </label>
          <label className="field">
            {h ? 'दुकान (वैकल्पिक)' : 'Pharmacy (optional)'}
            <input name="pharmacy" maxLength={100} />
          </label>
          <label className="field">
            {h ? 'ज़िला (वैकल्पिक)' : 'District (optional)'}
            <select name="district">
              <option value="">—</option>
              {districts.map((d) => (
                <option key={d}>{d}</option>
              ))}
            </select>
          </label>
        </div>
        <label className="field">
          {h ? 'संदेश (वैकल्पिक)' : 'Message (optional)'}
          <textarea name="message" maxLength={500} />
        </label>
        <label style={{ fontSize: 14 }}>
          <input type="checkbox" name="consent" required />{' '}
          {h ? 'इस अनुरोध के लिए मुझसे संपर्क कर सकते हैं।' : 'I agree to be contacted about this request.'}
        </label>
        {local && (
          <small className="muted">
            {h ? 'स्थानीय टेस्ट। कॉल नहीं होगा।' : 'Local preview. Saves a test request only.'}
          </small>
        )}
        <button className="btn">{h ? 'अनुरोध भेजें' : 'Request callback'}</button>
      </form>
    </section>
  )
}
