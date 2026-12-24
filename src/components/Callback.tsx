import Enquiry from './Enquiry'
import { support } from '@/lib/web'
import { assertOrigin, throttle } from '@/lib/auth'
import { write, local } from '@/lib/db'
import { randomUUID } from 'node:crypto'
import { headers } from 'next/headers'
import { redirect } from 'next/navigation'
import { districts } from '@/lib/districts'
import type { Case } from '@/lib/cases'
export default function Callback({ lang, page = false }: { lang: string; page?: boolean }) {
  const Heading = page ? 'h1' : 'h2'
  const FormTitle = page ? 'h2' : 'h3'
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
        <p className="eyebrow">{h ? 'Sunniva AI से संपर्क करें' : 'Koi sawaal? Talk to Sunniva AI'}</p>
        <Heading>
          {page
            ? h
              ? 'Pharmly से बात करें'
              : 'Contact Pharmly'
            : h
              ? 'वेबसाइट बनाने में मदद चाहिए?'
              : 'Want help setting up your website?'}
        </Heading>
        <p className="muted">
          {h
            ? 'प्लान चुनने या दवाओं की सूची डालने में मदद चाहिए तो हमें कॉल करें या WhatsApp पर पूछें।'
            : 'Call or message us about plans, adding medicines or setting up your shop. You can also leave your number and ask us to call you.'}
        </p>
        <div className="stack contactOptions">
          <Enquiry hi={h} />
          <a className="eyebrow" href={'mailto:' + support}>
            {support}
          </a>
        </div>
      </div>
      <form action={lead} className="panel stack">
        <FormTitle>{h ? 'हमें अपना नंबर दें' : 'Ask us to call you'}</FormTitle>
        <div className="grid2">
          <label className="field">
            {h ? 'नाम' : 'Your name'}
            <input name="name" autoComplete="name" required maxLength={100} />
          </label>
          <label className="field">
            {h ? 'मोबाइल' : 'Mobile number'}
            <input
              type="tel"
              name="mobile"
              autoComplete="tel-national"
              inputMode="tel"
              placeholder={h ? '10 अंकों का नंबर' : '10-digit number'}
              required
              pattern="[6-9][0-9]{9}"
              maxLength={10}
            />
          </label>
        </div>
        <details className="moreDetails">
          <summary>
            {h ? 'कुछ और बताना चाहें तो यहाँ लिखें' : 'Add shop details or a message (optional)'}
          </summary>
          <div className="grid2">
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
        </details>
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
