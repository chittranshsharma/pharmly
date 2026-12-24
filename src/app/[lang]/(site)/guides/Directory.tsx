'use client'

import { useState } from 'react'
import Link from 'next/link'
import { ArrowUpRight, Search } from 'lucide-react'
import type { Lang } from '@/lib/model'
import s from './guides.module.css'

type Entry = { slug: string; title: string; summary: string; keywords: string }
export default function Directory({ entries, lang }: { entries: Entry[]; lang: Lang }) {
  const hi = lang === 'hi'
  const [query, setQuery] = useState('')
  const terms = query.trim().toLowerCase().split(/\s+/)
  const results = entries.filter((entry) =>
    terms.every((term) => entry.keywords.includes(term) || entry.slug.includes(term)),
  )
  return (
    <>
      <label className={'field no-print ' + s.search}>
        {hi ? 'गाइड खोजें' : 'Search guides'}
        <span>
          <Search size={19} aria-hidden />
          <input
            value={query}
            type="search"
            maxLength={90}
            placeholder={hi ? 'स्टॉक, QR, लाइसेंस…' : 'Stock, QR, licence…'}
            onChange={(e) => setQuery(e.target.value)}
          />
        </span>
      </label>
      <div className={s.result} role="status">
        <span className="muted">
          {results.length} / {entries.length} {hi ? 'गाइड' : 'guides'}
        </span>
        {query && (
          <button type="button" onClick={() => setQuery('')}>
            {hi ? 'खोज हटाएँ' : 'Clear search'}
          </button>
        )}
      </div>
      {results.length === 0 ? (
        <p>
          {hi
            ? 'कोई गाइड नहीं मिली। छोटा शब्द खोजें या खोज हटाएँ।'
            : 'No matching guide. Try a shorter term or clear your search.'}
        </p>
      ) : (
        <ul className={s.links}>
          {results.map((entry) => (
            <li key={entry.slug}>
              <Link href={'/' + lang + '/guides/' + entry.slug}>
                <div>
                  <h2>{entry.title}</h2>
                  <p>{entry.summary}</p>
                </div>
                <ArrowUpRight size={22} aria-hidden />
              </Link>
            </li>
          ))}
        </ul>
      )}
    </>
  )
}
