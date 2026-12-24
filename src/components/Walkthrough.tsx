'use client'
import { useState } from 'react'
import { ArrowRight, FileSpreadsheet, RotateCcw } from 'lucide-react'
import Link from 'next/link'
export default function Walkthrough({ lang }: { lang: string }) {
  const h = lang === 'hi'
  const [s, set] = useState(0)
  const copy = h
    ? [
        ['अपनी फ़ाइल चुनें', 'Marg से स्टॉक रिपोर्ट निकालें या Excel और CSV की फ़ाइल चुनें।'],
        ['बदलाव देखें', 'मात्रा जाँचें और सूची से हटने वाली दवाओं की पुष्टि करें।'],
        ['सूची प्रकाशित करें', 'आपके उसी QR पर ग्राहक नई सूची देख सकते हैं।'],
      ]
    : [
        [
          'Start with your stock file',
          'Use a Marg export, an Excel sheet or a CSV. We’ll suggest which columns match your medicines.',
        ],
        [
          'Check what changed',
          'Spot missing rows and changes in availability before replacing the list. You decide when it goes live.',
        ],
        [
          'Share one link',
          'Your counter QR stays the same. Customers see the new list, the update date and how to reach you.',
        ],
      ]
  return (
    <section id="how" className="walk">
      <div className="wrap block split">
        <div>
          <p className="eyebrow">{h ? 'कैसे काम करता है' : 'How it works'}</p>
          <h2>{h ? 'फ़ाइल से फ़ोन तक।' : 'From spreadsheet to shopfront.'}</h2>
          <div className="steps">
            {copy.map(([title, body], i) => (
              <button key={i} aria-pressed={i === s} onClick={() => set(i)}>
                <span>{i + 1}</span>
                <div>
                  <strong>{title}</strong>
                  {i === s && <p>{body}</p>}
                </div>
              </button>
            ))}
          </div>
        </div>
        <div className="mini">
          <div className="row">
            <FileSpreadsheet color="#157654" size={22} />
            <b>stock.xlsx</b>
            <small>{h ? 'उदाहरण' : 'Interactive sample'}</small>
          </div>
          <div className="minitable" key={s}>
            <div>
              <span>{h ? 'दवा' : 'Medicine'}</span>
              <span>
                {[h ? 'मात्रा' : 'Quantity', h ? 'बदलाव' : 'Change', h ? 'उपलब्धता' : 'Availability'][s]}
              </span>
            </div>
            {['ORS powder', 'Saline spray', 'Paracetamol 500 mg', 'Vitamin C'].map((v, i) => (
              <div key={i}>
                <span>{v}</span>
                <b>
                  {s === 0
                    ? [14, 6, 0, 24][i]
                    : s === 1
                      ? ['12 → 14', '0 → 6', '8 → 0', '+ 24'][i]
                      : i === 2
                        ? h
                          ? 'खत्म'
                          : 'Out of stock'
                        : h
                          ? 'उपलब्ध'
                          : 'In stock'}
                </b>
              </div>
            ))}
          </div>
          {s < 2 ? (
            <button className="btn" onClick={() => set(s + 1)}>
              {s === 0
                ? h
                  ? 'बदलाव देखें'
                  : 'Review changes'
                : h
                  ? 'उदाहरण अपडेट करें'
                  : 'Apply sample update'}
              <ArrowRight size={17} />
            </button>
          ) : (
            <div className="row">
              <Link className="btn" href={'/' + lang + '/store/sample/medicines'}>
                {h ? 'डेमो खोलें' : 'View sample list'}
                <ArrowRight size={17} />
              </Link>
              <button onClick={() => set(0)} aria-label="Reset">
                <RotateCcw />
              </button>
            </div>
          )}
        </div>
      </div>
    </section>
  )
}
