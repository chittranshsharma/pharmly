'use client'

import { useDeferredValue, useEffect, useMemo, useRef, useState } from 'react'
import {
  ChevronLeft,
  ChevronRight,
  CircleCheck,
  CircleHelp,
  CircleMinus,
  Clock3,
  Search as Lens,
  X,
} from 'lucide-react'
import { matches, searchLimit, type Listing } from '@/lib/store'
import { count } from './Activity'
import styles from './store.module.css'

type Props = {
  first: Listing[]
  total: number
  version: number
  checked: string
  overdue: boolean
  hospital: boolean
  hi: boolean
  pageSize: number
  path: string
  insights: boolean
  layout: number
}
const rupee = new Intl.NumberFormat('en-IN', {
  style: 'currency',
  currency: 'INR',
})
function Product({ row, hi, number }: { row: Listing; hi: boolean; number: number }) {
  const status = {
    in: [CircleCheck, hi ? 'उपलब्ध' : 'In stock'],
    out: [CircleMinus, hi ? 'उपलब्ध नहीं' : 'Out of stock'],
    unknown: [CircleHelp, hi ? 'पुष्टि करें' : 'Call to confirm'],
  } as const
  const [Icon, label] = status[row.availability]
  return (
    <li className={styles.product}>
      <div className={styles.drug}>
        {number > 0 && <span className={styles.index}>{number}</span>}
        <div>
          <strong>{row.name}</strong>
          {(row.pack || row.maker) && <span>{[row.pack, row.maker].filter(Boolean).join(' · ')}</span>}
          {row.prices && (
            <span className={styles.prices}>
              PTR {rupee.format(row.prices[0] / 100)} · PTC {rupee.format(row.prices[1] / 100)}
            </span>
          )}
        </div>
      </div>
      <span className={styles.status} data-status={row.availability}>
        <Icon size={19} aria-hidden="true" />
        {label}
      </span>
    </li>
  )
}

export default function Search({
  first,
  total,
  version,
  checked,
  overdue,
  hospital,
  hi,
  pageSize,
  path,
  insights,
  layout,
}: Props) {
  const [query, setQuery] = useState('')
  const [page, setPage] = useState(0)
  const [rows, setRows] = useState(first)
  const [loading, setLoading] = useState<'idle' | 'loading' | 'failed'>('idle')
  const busy = useRef(false)
  const field = useRef<HTMLInputElement>(null)
  const results = useRef<HTMLDivElement>(null)
  const recorded = useRef(new Set<number>())
  const text = useDeferredValue(query).trim()
  const pending = total > rows.length
  const ready = !pending || (!text && page === 0)
  const sorted = useMemo(
    () => (layout === 11 ? [...rows].sort((a, b) => a.name.localeCompare(b.name, 'en-IN')) : rows),
    [rows, layout],
  )
  const found = useMemo(
    () => (text ? sorted.filter((row) => matches(row, text)) : sorted),
    [text, sorted],
  )
  const size = text ? found.length : total
  const start = page * pageSize
  const end = Math.min(start + pageSize, size)
  const single = ready && text.length >= 3 && found.length === 1 ? rows.indexOf(found[0]) : -1
  useEffect(() => {
    if (!insights || single < 0 || recorded.current.has(single)) return
    const timer = setTimeout(() => {
      if (document.visibilityState !== 'visible') return
      recorded.current.add(single)
      count(path, { type: 'match', index: single, version })
    }, 1500)
    return () => clearTimeout(timer)
  }, [single, text, path, version, insights])

  async function load() {
    if (!pending || busy.current || !path) return
    busy.current = true
    setLoading('loading')
    try {
      const response = await fetch(path + '/catalogue', {
        cache: 'no-store',
        credentials: 'omit',
      })
      if (!response.ok) throw Error()
      const data = await response.json()
      if (version !== data.version || hospital !== data.hospital || data.rows.length !== total)
        throw Error()
      setRows(data.rows)
      setLoading('idle')
    } catch {
      setLoading('failed')
    } finally {
      busy.current = false
    }
  }
  function changePage(n: number) {
    void load()
    setPage(n)
    results.current?.focus()
    results.current?.scrollIntoView({ block: 'start' })
  }
  function clear() {
    setQuery('')
    setPage(0)
    field.current?.focus()
  }
  const placeholder = hi ? 'दवा का नाम, पैक या कंपनी' : 'Search medicines, pack or maker'
  return (
    <section className={styles.catalogue} aria-labelledby="availability">
      <div className={styles.intro}>
        <h2 id="availability">{hi ? 'उपलब्धता देखें' : 'Check availability'}</h2>
        <div role="search" className={styles.field}>
          <Lens aria-hidden="true" size={23} />
          <input
            ref={field}
            type="search"
            value={query}
            maxLength={searchLimit}
            aria-label={hi ? 'दवा खोजें' : 'Search medicines'}
            autoComplete="off"
            spellCheck={false}
            placeholder={placeholder}
            onFocus={() => void load()}
            onChange={(event) => {
              setQuery(event.target.value)
              setPage(0)
              void load()
            }}
          />
          {query && (
            <button type="button" aria-label={hi ? 'खोज हटाएँ' : 'Clear search'} onClick={clear}>
              <X size={20} />
            </button>
          )}
        </div>
        <div className={styles.date}>
          <span>
            <Clock3 aria-hidden="true" size={17} />
            {checked
              ? (hi ? 'पूरी सूची जाँची गई ' : 'Stock checked ') + checked
              : hi
                ? 'पूरी सूची की जाँच बाकी है'
                : 'Full list not yet confirmed'}
          </span>
          <span>
            {total} {hi ? 'दवाएँ' : total === 1 ? 'medicine' : 'medicines'}
          </span>
        </div>
      </div>
      {overdue && (
        <p className={styles.caution}>
          {hi
            ? 'सूची को जाँचे 14 दिन या अधिक हो गए हैं। आने से पहले फ़ोन पर पुष्टि करें।'
            : 'This list was checked at least 14 days ago. Call to confirm before visiting.'}
        </p>
      )}
      {hospital && (
        <p className={styles.info}>
          {hi
            ? 'PTR दुकान का खरीद मूल्य है और PTC ग्राहक का बिक्री मूल्य है। दोनों कीमतें उपलब्ध होने पर ही दिखाई जाती हैं।'
            : 'PTR is the pharmacy’s purchase price. PTC is the customer’s price. Prices appear only when both are listed.'}
        </p>
      )}
      <div className={styles.results} tabIndex={-1} ref={results}>
        <div role="status" aria-live="polite">
          {!ready ? (
            loading === 'failed' ? (
              <p>
                {hi ? 'सूची लोड नहीं हुई या बदल गई है।' : 'The list changed or couldn’t load.'}{' '}
                <button onClick={() => location.reload()}>{hi ? 'फिर लोड करें' : 'Reload list'}</button>
              </p>
            ) : (
              <p>{hi ? 'सूची खुल रही है…' : 'Loading list…'}</p>
            )
          ) : !total ? (
            <p>
              {hi
                ? 'अभी कोई दवा सूचीबद्ध नहीं है। जानकारी के लिए दुकान से संपर्क करें।'
                : 'No medicines listed yet. Contact the shop to check availability.'}
            </p>
          ) : !size ? (
            <p>
              {hi
                ? 'कोई दवा नहीं मिली। नाम की वर्तनी जाँचें या दुकान से पूछें।'
                : 'No matches. Check the spelling or contact the shop.'}{' '}
              <button onClick={clear}>{hi ? 'सभी दवाएँ देखें' : 'Show all medicines'}</button>
            </p>
          ) : text || size > pageSize ? (
            <div className={styles.matchCount}>
              {start + 1}–{end} {hi ? 'कुल' : 'of'} {size} {hi ? 'परिणाम' : 'results'}
            </div>
          ) : null}
        </div>
        {ready && size > 0 && (
          <ul className={styles.list}>
            {found.slice(start, end).map((row, i) => {
              const letter = row.name.charAt(0).toUpperCase()
              const product = (
                <Product key={start + i} row={row} hi={hi} number={layout === 7 ? start + i + 1 : 0} />
              )
              return layout === 11 &&
                (!i || found[start + i - 1].name.charAt(0).toUpperCase() !== letter)
                ? [
                    <li className={styles.letter} key={'l' + i}>
                      {letter}
                    </li>,
                    product,
                  ]
                : product
            })}
          </ul>
        )}
        {ready && size > pageSize && (
          <div className={styles.pager}>
            <button disabled={page === 0} onClick={() => changePage(page - 1)}>
              <ChevronLeft size={17} />
              {hi ? 'पिछला' : 'Previous'}
            </button>
            <span>
              {page + 1} / {Math.ceil(size / pageSize)}
            </span>
            <button disabled={end === size} onClick={() => changePage(page + 1)}>
              {hi ? 'अगला' : 'Next'}
              <ChevronRight size={17} />
            </button>
          </div>
        )}
      </div>
      <p className={styles.info}>
        {hi ? 'स्टॉक बदल सकता है। आने से पहले फ़ोन करें।' : 'Stock can change. Call before you visit.'}
      </p>
    </section>
  )
}
