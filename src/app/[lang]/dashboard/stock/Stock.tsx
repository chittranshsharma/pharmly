'use client'

import { useMemo, useRef, useState, type FormEvent } from 'react'
import { useRouter } from 'next/navigation'
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  CalendarCheck2,
  FileSpreadsheet,
  FileUp,
  History,
  Plus,
  TriangleAlert,
  Trash2,
} from 'lucide-react'
import { plans, type Lang, type Item } from '@/lib/model'
import { columns, compare, fields, identity, incomplete, MAX_BYTES, type Mapping } from '@/lib/stock'
import type { Inventory, Headings, Preview } from '@/lib/stock-server'
import { labels, words, date, rupees } from './labels'
import { StockList } from './StockList'
import c from './stock.module.css'

type Step = 'list' | 'map' | 'review' | 'confirm' | 'manual' | 'remove' | 'recheck'
type Reply = Partial<Headings> & {
  inventory?: Inventory
  items?: Item[]
  token?: Preview
  error?: string
  row?: number
  field?: (typeof fields)[number]
}
type FileImport = Headings & { file: File }
const newFields = ['name', 'pack', 'maker', 'qty', 'ptr', 'ptc'] as const
function Totals({ counts, lang }: { counts: ReturnType<typeof compare>['counts']; lang: Lang }) {
  const t = words(lang)
  return (
    <div className={c.counts}>
      <span>
        <strong>{counts.added}</strong> {t('added', 'नई')}
      </span>
      <span>
        <strong>{counts.removed}</strong> {t('removed', 'हटेंगी')}
      </span>
      <span>
        <strong>{counts.out}</strong> {t('now unavailable', 'अब उपलब्ध नहीं')}
      </span>
      <span>
        <strong>{counts.restored}</strong> {t('restored', 'फिर उपलब्ध')}
      </span>
      {counts.updated + counts.unknown > 0 && (
        <span>
          <strong>{counts.updated + counts.unknown}</strong> {t('other updates', 'अन्य बदलाव')}
        </span>
      )}
    </div>
  )
}

export default function Stock({ lang, initial }: { lang: Lang; initial: Inventory }) {
  const router = useRouter()
  const t = words(lang),
    { fields: titles, errors } = labels(lang)
  const [stock, setStock] = useState(initial)
  const [step, setStep] = useState<Step>('list')
  const [fileData, setFile] = useState<FileImport>()
  const [preview, setPreview] = useState<{ items: Item[]; token: Preview }>()
  const [edit, setEdit] = useState<Item>()
  const [busy, setBusy] = useState(false)
  const [problem, setProblem] = useState('')
  const [errorCode, setErrorCode] = useState('')
  const [message, setMessage] = useState('')
  const [ack, setAck] = useState(false)
  const [filter, setFilter] = useState({ value: 'all', revision: 0 })
  const heading = useRef<HTMLHeadingElement>(null)
  const { items, tier, hospital, editable, live, checked } = stock
  const plan = plans[tier]
  const low = tier === 'Premium' ? stock.low : 0
  const lowCount = useMemo(
    () => items.filter((x) => x.qty !== null && x.qty > 0 && x.qty <= low).length,
    [items, low],
  )
  const diff = useMemo(() => (preview ? compare(items, preview.items) : null), [items, preview])
  const removed = diff?.counts.removed || 0
  const map = fileData?.map
  const headingRow = map && fileData ? fileData.sample[map.row] : []
  const records: Record<string, string> = {
    import: t('File import', 'फ़ाइल आयात'),
    add: t('Medicine added', 'दवा जोड़ी'),
    edit: t('Medicine edited', 'दवा बदली'),
    remove: t('Medicine removed', 'दवा हटाई'),
    recheck: t('Full list confirmed', 'पूरी सूची की पुष्टि'),
  }
  const headingText: Record<Step, string> = {
    list: t('Stock', 'स्टॉक'),
    map: t('Match your columns', 'कॉलम मिलाएँ'),
    review: t('Review stock update', 'स्टॉक में बदलाव जाँचें'),
    confirm: t('Confirm stock update', 'स्टॉक अपडेट की पुष्टि करें'),
    manual: edit ? t('Edit medicine', 'दवा बदलें') : t('Add medicine', 'दवा जोड़ें'),
    remove: t('Remove medicine?', 'दवा हटाएँ?'),
    recheck: t('Confirm the full list', 'पूरी सूची की पुष्टि करें'),
  }
  function focus() {
    requestAnimationFrame(() => {
      heading.current?.focus({ preventScroll: true })
      heading.current?.scrollIntoView({ block: 'start' })
    })
  }
  function move(next: Step) {
    setStep(next)
    setAck(false)
    setProblem('')
    setErrorCode('')
    setMessage('')
    focus()
    if (next === 'list') {
      setFile(undefined)
      setPreview(undefined)
      setEdit(undefined)
    }
  }
  function flashError(value: Reply) {
    const code = value.error || 'retry'
    setErrorCode(code)
    setProblem(
      [
        value.row ? t('Row ', 'पंक्ति ') + value.row : '',
        value.field ? titles[value.field] : '',
        errors[code] || errors.retry,
      ]
        .filter(Boolean)
        .join(' · '),
    )
    focus()
  }
  function changeFilter(value: string) {
    setFilter((f) => ({ value, revision: f.revision + 1 }))
  }
  async function post(action: string, form = new FormData(), file?: File): Promise<Reply> {
    form.set('action', action)
    form.set('scope', stock.scope)
    form.set('version', String(stock.version))
    if (file && file.size > 3800000) {
      if (file.size > MAX_BYTES) return { error: 'size' }
      const segment = new FormData()
      segment.set('scope', stock.scope)
      segment.set('action', 'segment')
      segment.set('file', file.slice(0, 1800000), 'part')
      const r = await fetch('/' + lang + '/dashboard/stock/update', { method: 'POST', body: segment })
      const data = await r.json()
      if (!r.ok || !data.id) return { error: data.error || 'retry' }
      form.set('segment', data.id)
      form.set('file', file.slice(1800000), file.name)
    } else if (file) form.set('file', file)
    const response = await fetch('/' + lang + '/dashboard/stock/update', {
      method: 'POST',
      body: form,
      cache: 'no-store',
    })
    return response.json()
  }
  async function run(operation: () => Promise<void>) {
    if (busy) return
    setBusy(true)
    setProblem('')
    setMessage('')
    setErrorCode('')
    try {
      await operation()
    } catch {
      flashError({ error: 'retry' })
    } finally {
      setBusy(false)
    }
  }
  function upload(file: File) {
    if (file.size > MAX_BYTES) return flashError({ error: 'size' })
    void run(async () => {
      const result = await post('columns', new FormData(), file)
      if (!result.map || !result.sample) return flashError(result)
      setFile({
        file,
        map: result.map,
        sample: result.sample,
        saved: !!result.saved,
      })
      move('map')
    })
  }
  function remap(map: Mapping) {
    if (!fileData) return
    setFile({ ...fileData, map, saved: false })
    setProblem('')
    setPreview(undefined)
  }
  async function review(stale = false) {
    if (!fileData) return
    const data = new FormData()
    data.set('map', JSON.stringify(fileData.map))
    const result = await post('review', data, fileData.file)
    if (!result.items || !result.token || !result.inventory) {
      move('map')
      return flashError(result)
    }
    setStock(result.inventory)
    setPreview({ items: result.items, token: result.token })
    changeFilter('all')
    move('review')
    if (stale) flashError({ error: 'stale' })
  }
  function save(action: string, event?: FormEvent<HTMLFormElement>) {
    event?.preventDefault()
    const data = event ? new FormData(event.currentTarget) : new FormData()
    if (ack) data.set('ack', 'yes')
    if (action === 'publish') {
      data.set('map', JSON.stringify(map))
      data.set('token', JSON.stringify(preview?.token))
      data.set('confirm', 'yes')
    }
    if (edit) data.set('key', identity(edit))
    void run(async () => {
      const result = await post(action, data, action === 'publish' ? fileData?.file : undefined)
      if (!result.inventory) {
        if (result.error === 'stale' && action === 'publish') return review(true)
        return flashError(result)
      }
      setStock(result.inventory)
      changeFilter('all')
      move('list')
      setMessage(
        action === 'threshold'
          ? t('Low stock alert saved.', 'कम स्टॉक की सूचना सहेजी गई।')
          : action === 'recheck'
            ? t(
                'Full list confirmed. The stock date has been updated.',
                'पूरी सूची की पुष्टि हो गई। स्टॉक की तारीख बदल गई है।',
              )
            : result.inventory.live
              ? t(
                  'Stock saved. The store now shows this list.',
                  'स्टॉक सहेजा गया। यह सूची अब दुकान पर दिख रही है।',
                )
              : t(
                  'Stock saved privately. Your shop is still a draft.',
                  'स्टॉक निजी रूप से सहेजा गया। आपकी दुकान अभी ड्राफ़्ट है।',
                ),
      )
      router.refresh()
    })
  }
  const back = (target: Step = 'list', caption = t('Cancel', 'रद्द करें')) => (
    <button type="button" className="btn secondary" disabled={busy} onClick={() => move(target)}>
      {caption}
    </button>
  )
  const priceNotice = (
    <p className="muted">
      {hospital
        ? t(
            'Customers see PTR and PTC only when both prices are present. Quantities stay private.',
            'ग्राहक PTR और PTC तभी देखेंगे जब दोनों मूल्य दर्ज हों। मात्रा निजी रहेगी।',
          )
        : t(
            'Quantities and prices stay private in retail mode. Customers only see availability.',
            'खुदरा मोड में मात्रा और मूल्य निजी रहते हैं। ग्राहक केवल उपलब्धता देखेंगे।',
          )}
    </p>
  )
  const fileStep = step === 'map' ? 1 : step === 'review' ? 2 : step === 'confirm' ? 3 : 0
  const incoming = preview?.items || []
  const unknown = incoming.filter((x) => x.qty === null).length
  const unpriced = hospital ? incoming.filter(incomplete).length : 0
  const uploadButton = (
    <label className={'btn ' + c.upload}>
      <FileUp size={18} aria-hidden />
      {t('Import stock', 'स्टॉक आयात करें')}
      <input
        type="file"
        accept=".xlsx,.xls,.csv"
        disabled={busy}
        onChange={(e) => {
          const f = e.target.files?.[0]
          e.target.value = ''
          if (f) upload(f)
        }}
      />
    </label>
  )
  const confirmCheck = (text: string) => (
    <label className={c.ack}>
      <input type="checkbox" checked={ack} onChange={(e) => setAck(e.target.checked)} />
      <span>{text}</span>
    </label>
  )
  return (
    <div className={'stack ' + c.root} aria-busy={busy}>
      <div className={c.between}>
        <h1 tabIndex={-1} ref={heading}>
          {headingText[step]}
        </h1>
        {fileStep > 0 ? (
          <span className="muted">{t('Step ' + fileStep + ' of 3', 'चरण ' + fileStep + ' / 3')}</span>
        ) : step === 'list' && editable ? (
          <div className="row">
            <button
              className="btn secondary"
              type="button"
              disabled={busy}
              onClick={() => {
                setEdit(undefined)
                move('manual')
              }}
            >
              <Plus size={17} aria-hidden />
              {t('Add medicine', 'दवा जोड़ें')}
            </button>
            {uploadButton}
          </div>
        ) : null}
      </div>
      {busy && (
        <div className={c.working} role="status">
          {t('Working on your stock list…', 'स्टॉक सूची पर काम हो रहा है…')}
        </div>
      )}
      {problem && (
        <div className="error" role="alert">
          {problem}{' '}
          {['session', 'retry'].includes(errorCode) || (errorCode === 'stale' && step !== 'review') ? (
            <button type="button" className={c.link} onClick={() => window.location.reload()}>
              {t('Reload list', 'सूची फिर लोड करें')}
            </button>
          ) : null}
        </div>
      )}
      {message && (
        <div className={c.success} role="status">
          <CheckCircle2 size={20} aria-hidden />
          {message}
        </div>
      )}
      {step === 'list' && (
        <>
          {!editable && (
            <div className={c.warn}>
              <TriangleAlert size={20} aria-hidden />
              {errors.locked}
            </div>
          )}
          <div className={'panel ' + c.summary}>
            <div>
              <div className={c.total}>
                <strong>{items.length.toLocaleString('en-IN')}</strong> {t('medicines', 'दवाएँ')}
              </div>
              <span className="muted">
                {tier} · {t('Limit', 'सीमा')} {plan.limit.toLocaleString('en-IN')}
              </span>
            </div>
            <div>
              <strong>{t('Last full check', 'आखिरी पूरी जाँच')}</strong>
              <div>
                {checked ? date(checked, lang, true) : t('Not confirmed yet', 'अभी पुष्टि नहीं हुई')}
              </div>
              {checked > 0 && (
                <small className={stock.due ? c.amber : 'muted'}>
                  {stock.due
                    ? t('Check due since ', 'जाँच बाकी है, तारीख ')
                    : t('Next check ', 'अगली जाँच ')}
                  {date(checked + 7 * 86400000, lang)}
                </small>
              )}
            </div>
            {items.length > 0 && editable && (
              <button
                type="button"
                className="btn secondary"
                disabled={busy}
                onClick={() => move('recheck')}
              >
                <CalendarCheck2 size={17} aria-hidden />
                {t('Confirm full list', 'पूरी सूची की पुष्टि')}
              </button>
            )}
          </div>
          {editable && (
            <details className={c.guide} open={!items.length}>
              <summary>
                <FileSpreadsheet size={20} aria-hidden />
                {t('Import from Excel or billing software', 'Excel या बिलिंग सॉफ़्टवेयर से आयात करें')}
              </summary>
              <p>
                {t(
                  'Export a complete stock list from Marg, Busy, Tally, GoFrugal or RetailGraph. Choose XLSX, XLS or UTF-8 CSV up to 5 MB and 20,000 product rows. Use the first sheet and put headings in the first 25 rows.',
                  'Marg, Busy, Tally, GoFrugal या RetailGraph से पूरी सूची निर्यात करें। पहली शीट में शीर्षक पहली 25 पंक्तियों में रखें। XLSX, XLS या UTF-8 CSV फ़ाइल अधिकतम 5 MB और 20,000 दवा पंक्तियों तक रखें।',
                )}
              </p>
              <p>
                {t(
                  'Only the medicine name is required. Use values without formulas. Review the changes before replacing your list. Leave out patient and customer details.',
                  'केवल दवा का नाम ज़रूरी है। फ़ॉर्मूले हटाकर मान रखें। सूची बदलने से पहले बदलाव जाँचें। मरीज़ों या ग्राहकों की जानकारी न डालें।',
                )}
              </p>
              <a href="/sample.csv" download>
                {t('Download sample CSV', 'नमूना CSV डाउनलोड करें')}
              </a>
            </details>
          )}
          {tier === 'Premium' && (
            <div className={c.alertBox}>
              <div>
                <strong>{t('Low stock alerts', 'कम स्टॉक की सूचना')}</strong>
                <p>
                  {low
                    ? t(
                        lowCount +
                          (lowCount === 1 ? ' medicine has 1–' : ' medicines have 1–') +
                          low +
                          ' units left.',
                        lowCount + ' दवाओं की 1–' + low + ' इकाइयाँ बची हैं।',
                      )
                    : t('Alerts are off.', 'सूचनाएँ बंद हैं।')}
                </p>
                {lowCount > 0 && (
                  <button className={c.link} type="button" onClick={() => changeFilter('low')}>
                    {t('Show low stock', 'कम स्टॉक देखें')}
                  </button>
                )}
              </div>
              {editable && (
                <form onSubmit={(e) => save('threshold', e)} className={c.threshold}>
                  <label className="field">
                    {t('Alert at or below (0 disables)', 'इस मात्रा तक सूचना (0 पर बंद)')}
                    <input name="low" defaultValue={low} inputMode="numeric" maxLength={6} />
                  </label>
                  <button className="btn secondary" disabled={busy}>
                    {t('Save alert', 'सूचना सहेजें')}
                  </button>
                </form>
              )}
            </div>
          )}
          {items.length ? (
            <>
              <StockList
                lang={lang}
                hospital={hospital}
                low={low}
                key={filter.revision}
                start={filter.value}
                items={items}
                onEdit={
                  editable
                    ? (item) => {
                        setEdit(item)
                        move('manual')
                      }
                    : undefined
                }
              />
              {priceNotice}
            </>
          ) : (
            <p className="muted">
              {t(
                'Your list is empty. Import a file or add a medicine to get started.',
                'सूची खाली है। फ़ाइल आयात करें या एक दवा जोड़ें।',
              )}
            </p>
          )}
          <details className={c.history}>
            <summary>
              <History size={18} aria-hidden />
              {t('Stock history', 'स्टॉक का इतिहास')} · {plan.history} {t('days', 'दिन')}
            </summary>
            {!stock.history.length && (
              <p className="muted">
                {t('No updates during this period.', 'इस अवधि में कोई बदलाव नहीं हुआ।')}
              </p>
            )}
            <ol>
              {stock.history.map((entry, i) => (
                <li key={i}>
                  <div>
                    <strong>{records[entry.summary] || t('Stock update', 'स्टॉक अपडेट')}</strong>{' '}
                    {entry.version && <small>v{entry.version}</small>}
                  </div>
                  <span className="muted">{date(entry.date, lang, true)} IST</span>
                  {entry.total !== undefined && (
                    <span>
                      {t('Total', 'कुल')} {entry.total} · +{entry.added} / −{entry.removed} ·{' '}
                      {entry.changed} {t('changed', 'बदलीं')}
                    </span>
                  )}
                </li>
              ))}
            </ol>
          </details>
        </>
      )}
      {fileStep > 0 && fileData && (
        <div className={c.file}>
          <FileSpreadsheet size={23} aria-hidden />
          <strong>{fileData.file.name}</strong>
          {preview && step !== 'map' && (
            <span>
              {t(
                items.length + ' medicines now, ' + incoming.length + ' after saving',
                'अभी ' + items.length + ' दवाएँ हैं, सहेजने के बाद ' + incoming.length + ' होंगी',
              )}
            </span>
          )}
        </div>
      )}
      {step === 'map' && fileData && map && (
        <>
          <div className={c.between}>
            <label className={'field ' + c.headerRow}>
              {t('Header row', 'शीर्षक पंक्ति')}
              <select
                value={map.row}
                onChange={(e) => remap(columns(fileData.sample, Number(e.target.value)))}
              >
                {fileData.sample.slice(0, 25).map(
                  (row, i) =>
                    row.some((x) => x.trim()) && (
                      <option key={i} value={i}>
                        {i + 1} · {row.filter(Boolean).join(' / ').slice(0, 65)}
                      </option>
                    ),
                )}
              </select>
            </label>
            <button className={c.link} type="button" onClick={() => move('list')}>
              <ArrowLeft size={16} aria-hidden />
              {t('Choose another file', 'दूसरी फ़ाइल चुनें')}
            </button>
          </div>
          <p className="muted">
            {fileData.saved
              ? t(
                  'Using your saved column choices for these headings. Check each sample.',
                  'इन शीर्षकों के लिए पिछले चुने गए कॉलम दिख रहे हैं। नमूने जाँचें।',
                )
              : t(
                  'Match the headings with the first two sample rows below. Only the medicine name is required.',
                  'नीचे दिए गए पहले दो नमूनों से शीर्षक मिलाएँ। केवल दवा का नाम ज़रूरी है।',
                )}
          </p>
          <div className={'panel ' + c.mapping}>
            {fields.map((field) => (
              <label key={field} className="field">
                {titles[field]}
                {field === 'name' ? ' *' : ''}
                <select
                  value={map[field]}
                  onChange={(e) => remap({ ...map, [field]: Number(e.target.value) })}
                >
                  <option value={-1}>
                    {field === 'name' ? t('Choose column', 'कॉलम चुनें') : t('Skip', 'छोड़ें')}
                  </option>
                  {headingRow.map((value, i) => (
                    <option key={i} value={i}>
                      {i + 1} · {value || t('Untitled', 'बिना शीर्षक')}
                    </option>
                  ))}
                </select>
                {map[field] >= 0 && (
                  <small className="muted">
                    {fileData.sample
                      .slice(map.row + 1, map.row + 3)
                      .map((row) => row[map[field]] || '—')
                      .join(' · ')}
                  </small>
                )}
              </label>
            ))}
          </div>
          <p>
            {t(
              'Leave quantity blank for unknown. Zero means unavailable. For batches with identical medicine, strength, pack, manufacturer and prices, quantities are added. Select MRP only if it is your actual sale price.',
              'मात्रा अज्ञात हो तो खाली छोड़ें। शून्य का अर्थ अनुपलब्ध है। एक जैसी दवा, स्ट्रेंथ, पैक, निर्माता और मूल्यों वाले बैच की मात्राएँ जुड़ जाती हैं। MRP तभी चुनें जब वही बिक्री मूल्य हो।',
            )}
          </p>
          {priceNotice}
          <div className={c.actions}>
            {back()}
            <button
              className="btn"
              type="button"
              disabled={busy || map.name === -1}
              onClick={() => run(() => review())}
            >
              {t('Review changes', 'बदलाव जाँचें')} <ArrowRight size={17} aria-hidden />
            </button>
          </div>
        </>
      )}
      {diff && preview && (step === 'review' || step === 'confirm') && (
        <>
          <Totals counts={diff.counts} lang={lang} />
          {removed > 0 && (
            <div className={c.warn}>
              <TriangleAlert size={22} aria-hidden />
              <strong>
                {t(
                  removed +
                    (removed === 1
                      ? ' medicine is missing and will be removed.'
                      : ' medicines are missing and will be removed.'),
                  removed + ' दवाएँ इस फ़ाइल में नहीं हैं। सहेजने पर ये दवाएँ हट जाएँगी।',
                )}
              </strong>
              <button
                className={c.link}
                type="button"
                onClick={() => {
                  changeFilter('removed')
                  if (step === 'confirm') move('review')
                }}
              >
                {t('Check removals', 'हटने वाली दवाएँ देखें')}
              </button>
            </div>
          )}
          {(unknown > 0 || unpriced > 0) && (
            <div className={c.attention}>
              {unknown > 0 && (
                <p>
                  {t(
                    'Unknown quantity for ' +
                      unknown +
                      (unknown === 1
                        ? ' medicine. Customers will need to confirm availability.'
                        : ' medicines. Customers will need to confirm availability.'),
                    'मात्रा अज्ञात है, कुल ' + unknown + ' दवाएँ। ग्राहकों को उपलब्धता की पुष्टि करनी होगी।',
                  )}
                </p>
              )}
              {unpriced > 0 && (
                <p>
                  {t(
                    unpriced + ' medicines lack one or both prices and will appear without prices.',
                    unpriced + ' दवाओं के एक या दोनों मूल्य नहीं हैं। ये दवाएँ बिना मूल्यों के दिखेंगी।',
                  )}
                </p>
              )}
            </div>
          )}
          {step === 'review' ? (
            <>
              <StockList
                key={filter.revision}
                lang={lang}
                items={items}
                changes={diff.changes}
                hospital={hospital}
                start={filter.value}
              />
              <p className="muted">
                {t(
                  'A dash means the row or price is missing. Quantities refer to stock, not pack size.',
                  'डैश का अर्थ है पंक्ति या मूल्य नहीं मिला। मात्रा स्टॉक की है, पैक के आकार की नहीं।',
                )}
              </p>
              <div className={c.actions}>
                {back('map', t('Change columns', 'कॉलम बदलें'))}
                <button className="btn" type="button" onClick={() => move('confirm')}>
                  {t('Continue to confirmation', 'पुष्टि के लिए आगे बढ़ें')}{' '}
                  <ArrowRight size={17} aria-hidden />
                </button>
              </div>
            </>
          ) : (
            <>
              <div className="panel stack">
                <h2>{t('Replace the entire stock list?', 'पूरी स्टॉक सूची बदलें?')}</h2>
                <p>
                  {live
                    ? t(
                        'All changes will appear in your public store immediately. This updates the full check date.',
                        'सभी बदलाव तुरंत आपकी सार्वजनिक दुकान में दिखेंगे। पूरी जाँच की तारीख भी बदल जाएगी।',
                      )
                    : t(
                        'This saves the full list and check date privately. Your store stays in draft until you publish it.',
                        'पूरी सूची और जाँच की तारीख निजी रूप से सहेजी जाएँगी। प्रकाशित करने तक दुकान ड्राफ़्ट रहेगी।',
                      )}
                </p>
                {priceNotice}
                {removed > 0 &&
                  confirmCheck(
                    t(
                      'I understand that ' + removed + ' medicines will be removed.',
                      'मैं समझता हूँ कि ' + removed + ' दवाएँ हट जाएँगी।',
                    ),
                  )}
              </div>
              <div className={c.actions}>
                {back('review', t('Back to review', 'फिर से जाँचें'))}
                <button
                  type="button"
                  className="btn"
                  disabled={busy || (removed > 0 && !ack)}
                  onClick={() => save('publish')}
                >
                  {t(
                    (live ? 'Publish ' : 'Save ') +
                      incoming.length +
                      (incoming.length === 1 ? ' medicine' : ' medicines'),
                    incoming.length + ' दवाएँ ' + (live ? 'प्रकाशित करें' : 'सहेजें'),
                  )}
                </button>
              </div>
            </>
          )}
        </>
      )}
      {step === 'manual' && (
        <form className="panel stack" noValidate onSubmit={(e) => save('manual', e)}>
          <p>
            {t(
              'Include the strength in the medicine name. Leave quantity blank if unknown or enter zero if unavailable.',
              'नाम में दवा की स्ट्रेंथ लिखें। मात्रा अज्ञात हो तो खाली छोड़ें, अनुपलब्ध हो तो शून्य लिखें।',
            )}
          </p>
          <div className={c.mapping}>
            {newFields.map((key) => (
              <label key={key} className="field">
                {titles[key]}
                {key === 'name' ? ' *' : ''}
                <input
                  name={key}
                  required={key === 'name'}
                  maxLength={key === 'name' ? 160 : key === 'maker' ? 120 : key === 'pack' ? 80 : 16}
                  inputMode={
                    key === 'qty' ? 'numeric' : key === 'ptr' || key === 'ptc' ? 'decimal' : 'text'
                  }
                  defaultValue={
                    key === 'ptr' || key === 'ptc' ? rupees(edit?.[key]) : (edit?.[key] ?? '')
                  }
                />
              </label>
            ))}
          </div>
          {priceNotice}
          <p className="muted">
            {t(
              'Saving changes this medicine only. The last full check date stays the same.',
              'केवल इस दवा में बदलाव होगा। पूरी जाँच की तारीख नहीं बदलेगी।',
            )}
          </p>
          <div className={c.actions}>
            {back()}
            {edit && items.length > 1 && (
              <button
                className={c.link + ' ' + c.red}
                type="button"
                disabled={busy}
                onClick={() => move('remove')}
              >
                <Trash2 size={17} aria-hidden />
                {t('Remove', 'हटाएँ')}
              </button>
            )}
            <button className="btn" disabled={busy}>
              {t('Save medicine', 'दवा सहेजें')}
            </button>
          </div>
        </form>
      )}
      {step === 'remove' && edit && (
        <div className="panel stack">
          <div>
            <strong>
              {edit.name} {edit.pack}
            </strong>{' '}
            · {edit.maker}
          </div>
          {confirmCheck(
            t(
              'Remove this medicine from my list. To keep it listed as unavailable, set its quantity to zero instead.',
              'इस दवा को सूची से हटाएँ। इसे अनुपलब्ध दिखाने के लिए मात्रा शून्य कर सकते हैं।',
            ),
          )}
          <div className={c.actions}>
            {back('manual')}
            <button
              className="btn danger"
              type="button"
              disabled={busy || !ack}
              onClick={() => save('remove')}
            >
              {t('Remove medicine', 'दवा हटाएँ')}
            </button>
          </div>
        </div>
      )}
      {step === 'recheck' && (
        <>
          <p>
            {t(
              'Check every medicine before refreshing the stock date. Go back to edit any incorrect entries first.',
              'तारीख बदलने से पहले हर दवा जाँचें। किसी भी गलती को सुधारने के लिए वापस जाएँ।',
            )}
          </p>
          <StockList items={items} lang={lang} hospital={hospital} low={low} />
          {confirmCheck(
            t(
              'I have checked all ' + items.length + ' medicines today.',
              'मैंने आज सभी ' + items.length + ' दवाओं की जाँच की है।',
            ),
          )}
          <div className={c.actions}>
            {back()}
            <button
              className="btn"
              type="button"
              disabled={busy || !ack}
              onClick={() => save('recheck')}
            >
              {t('Update check date', 'जाँच की तारीख बदलें')}
            </button>
          </div>
        </>
      )}
    </div>
  )
}
