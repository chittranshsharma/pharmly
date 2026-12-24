import { useMemo, useState } from 'react'
import {
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  CircleAlert,
  CircleMinus,
  CirclePlus,
  CircleHelp,
  PencilLine,
  Search,
} from 'lucide-react'
import type { Lang, Item } from '@/lib/model'
import { identity, incomplete, type Change, type ChangeKind } from '@/lib/stock'
import { words, rupees } from './labels'
import c from './stock.module.css'

type Props = {
  lang: Lang
  hospital: boolean
  low?: number
  onEdit?: (item: Item) => void
  items: Item[]
  changes?: Change[]
  start?: string
}
export function StockList({ lang, hospital, low, onEdit, items, changes, start = 'all' }: Props) {
  const t = words(lang)
  const [query, setQuery] = useState('')
  const [filter, setFilter] = useState(start)
  const [page, setPage] = useState(0)
  const [mode, setMode] = useState('all')
  const review = !!changes
  const isLow = (x: Item) => !!low && x.qty !== null && x.qty > 0 && x.qty <= low
  const missing = (x: Item) => x.qty === null || (hospital && incomplete(x))
  const filtered = useMemo(() => {
    const words = query.trim().toLowerCase().split(/\s+/)
    const list: Change[] = changes || items.map((after) => ({ after, kind: 'unchanged' }))
    return list.filter((row) => {
      const { after, kind } = row
      const x = after || row.before!
      if (filter === 'all' && changes && kind === 'unchanged') return false
      if (filter === 'focus' && (!after || (after.qty !== null && (!hospital || !incomplete(after)))))
        return false
      if (filter === 'low' && (!low || !x.qty || x.qty > low)) return false
      if ((filter === 'removed' && kind !== 'removed') || (filter === 'out' && x.qty !== 0)) return false
      if (filter === 'changes' && kind !== mode) return false
      const label = [x.name, x.pack, x.maker].join(' ').toLowerCase()
      return words.every((w) => label.includes(w))
    })
  }, [query, changes, items, filter, hospital, low, mode])
  const step = 12,
    position = Math.min(Math.max(Math.ceil(filtered.length / step) - 1, 0), page),
    offset = position * step
  const tabs: Record<string, string> = review
    ? {
        all: t('All changes', 'सभी बदलाव'),
        removed: t('Removed', 'हटाई गईं'),
        focus: t('Needs attention', 'ध्यान दें'),
        list: t('Full comparison', 'पूरी तुलना'),
      }
    : {
        all: t('All medicines', 'सभी दवाएँ'),
        out: t('Out of stock', 'स्टॉक ख़त्म'),
        ...(low ? { low: t('Low stock', 'कम स्टॉक') } : {}),
        focus: t('Needs attention', 'ध्यान दें'),
      }
  const states: Record<ChangeKind | 'low' | 'in', [string, typeof CirclePlus, string]> = {
    added: [t('Added', 'नई दवा'), CirclePlus, c.green],
    removed: [t('Removed', 'हटाई गई'), CircleMinus, c.red],
    out: [t('Out of stock', 'स्टॉक ख़त्म'), CircleAlert, c.amber],
    restored: [t('Back in stock', 'फिर उपलब्ध'), CheckCircle2, c.green],
    updated: [t('Updated', 'बदली गई'), CheckCircle2, c.blue],
    unknown: [t('Unknown', 'अज्ञात'), CircleHelp, c.muted],
    unchanged: [t('Unchanged', 'कोई बदलाव नहीं'), CheckCircle2, c.muted],
    low: [t('Low stock', 'कम स्टॉक'), CircleAlert, c.amber],
    in: [t('In stock', 'उपलब्ध'), CheckCircle2, c.green],
  }
  const qty = t('Quantity', 'मात्रा'),
    prev = t('Previous qty', 'पहले की मात्रा'),
    next = t('Incoming qty', 'नई मात्रा')
  const amount = (item?: Item) => (item ? (item.qty ?? t('Unknown', 'अज्ञात')) : '—')
  const prices = (item?: Item) =>
    item && (item.ptr != null || item.ptc != null) ? (
      <small>
        PTR {item.ptr == null ? '—' : '₹' + rupees(item.ptr)}
        <br />
        PTC {item.ptc == null ? '—' : '₹' + rupees(item.ptc)}
      </small>
    ) : null
  const reset = () => {
    setQuery('')
    setFilter('all')
    setMode('all')
    setPage(0)
  }
  const search = t('Find a medicine', 'दवा खोजें')
  return (
    <section
      className={c.list}
      aria-label={review ? t('Comparison', 'तुलना') : t('Current list', 'मौजूदा सूची')}
    >
      <div className={c.tools}>
        <div className={c.tabs}>
          {Object.entries(tabs).map(([key, value]) => (
            <button
              type="button"
              key={key}
              aria-pressed={filter === key}
              onClick={() => {
                setFilter(key)
                setMode('all')
                setPage(0)
              }}
            >
              {value}
            </button>
          ))}
        </div>
        <div className={c.find}>
          <label className={c.search}>
            <Search size={18} aria-hidden />
            <input
              type="search"
              value={query}
              aria-label={search}
              placeholder={search}
              maxLength={100}
              onChange={(e) => {
                setQuery(e.target.value)
                setPage(0)
              }}
            />
          </label>
          {review && (
            <select
              value={mode}
              aria-label={t('Change type', 'बदलाव का प्रकार')}
              onChange={(e) => {
                setMode(e.target.value)
                setFilter(e.target.value === 'all' ? 'all' : 'changes')
                setPage(0)
              }}
            >
              <option value="all">{t('Change type', 'बदलाव का प्रकार')}</option>
              {(['added', 'removed', 'out', 'restored', 'updated', 'unknown', 'unchanged'] as const).map(
                (k) => (
                  <option value={k} key={k}>
                    {states[k][0]}
                  </option>
                ),
              )}
            </select>
          )}
        </div>
      </div>
      <div className={c.table} role="table">
        <div className={c.heading} role="row">
          <div role="columnheader">{t('Medicine and pack', 'दवा और पैक')}</div>
          <div role="columnheader">{review ? prev : qty}</div>
          {review && <div role="columnheader">{next}</div>}
          <div role="columnheader">{review ? t('Change', 'बदलाव') : t('Availability', 'उपलब्धता')}</div>
          {!review && <div role="columnheader" aria-label={t('Action', 'कार्रवाई')} />}
        </div>
        {filtered.slice(offset, offset + step).map(({ before, after, kind }) => {
          const item = after || before!
          const [title, Icon, color] =
            states[
              review
                ? kind
                : item.qty === null
                  ? 'unknown'
                  : item.qty === 0
                    ? 'out'
                    : isLow(item)
                      ? 'low'
                      : 'in'
            ]
          return (
            <div role="row" key={identity(item)} className={c.entry}>
              <div role="cell" className={c.name}>
                <strong>{item.name}</strong> {item.pack && <span>{item.pack}</span>}
                {item.maker && <small>{item.maker}</small>}
                {after && missing(after) && hospital && incomplete(after) && (
                  <small className={c.amber}>{t('Missing price pair', 'दोनों मूल्य उपलब्ध नहीं')}</small>
                )}
              </div>
              <div role="cell" className={c.quantity}>
                <span>{review ? prev : qty}</span>
                {amount(review ? before : item)}
                {prices(review ? before : item)}
              </div>
              {review && (
                <div role="cell" className={c.quantity}>
                  <span>{next}</span>
                  {amount(after)}
                  {prices(after)}
                </div>
              )}
              <div role="cell" className={c.status + ' ' + color}>
                <Icon size={18} aria-hidden />
                {title}
              </div>
              {!review && (
                <div role="cell" className={c.edit}>
                  {onEdit && (
                    <button
                      type="button"
                      className={c.link}
                      onClick={() => onEdit(item)}
                      aria-label={t('Edit ', 'बदलें ') + item.name + ' ' + item.pack}
                    >
                      <PencilLine size={15} aria-hidden />
                      {t('Edit', 'बदलें')}
                    </button>
                  )}
                </div>
              )}
            </div>
          )
        })}
      </div>
      {!filtered.length && (
        <div className={c.zero}>
          {review && filter === 'all' && !query
            ? t(
                'No changes. You can still confirm the full list.',
                'कोई बदलाव नहीं है। फिर भी आप पूरी सूची की पुष्टि कर सकते हैं।',
              )
            : t(
                'No matches. Try another name or filter.',
                'कोई मिलान नहीं मिला। दूसरा नाम या फ़िल्टर आज़माएँ।',
              )}{' '}
          <button
            className={c.link}
            type="button"
            onClick={() => {
              reset()
              if (review) setFilter('list')
            }}
          >
            {t('Show all', 'सभी दिखाएँ')}
          </button>
        </div>
      )}
      <div className={c.between}>
        <span role="status" className="muted">
          {filtered.length > 0 && (
            <>
              {offset + 1}–{Math.min(offset + step, filtered.length)} / {filtered.length}
            </>
          )}
        </span>
        {filtered.length > step && (
          <div className="row">
            <button
              type="button"
              className={c.page}
              disabled={position === 0}
              onClick={() => setPage(position - 1)}
              aria-label={t('Previous page', 'पिछला पेज')}
            >
              <ChevronLeft size={18} />
            </button>
            <button
              type="button"
              className={c.page}
              disabled={offset + step >= filtered.length}
              onClick={() => setPage(position + 1)}
              aria-label={t('Next page', 'अगला पेज')}
            >
              <ChevronRight size={18} />
            </button>
          </div>
        )}
      </div>
    </section>
  )
}
