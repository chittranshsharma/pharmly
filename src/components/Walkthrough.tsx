'use client'
import { useState } from 'react'
import { ArrowRight, FileSpreadsheet, RotateCcw } from 'lucide-react'
import Link from 'next/link'
export default function Walkthrough({ lang }: { lang: string }) {
  const h = lang === 'hi'
  const [s, set] = useState(0)
  const copy = h
    ? [
        [
          'दवाओं की सूची डालें',
          'एक-एक करके दवा जोड़ें या Marg या Excel से सूची डालें। यहाँ चार दवाओं का उदाहरण देखें।',
        ],
        ['बदलाव देखें', 'मात्रा जाँचें और सूची से हटने वाली दवाओं की पुष्टि करें।'],
        ['सूची प्रकाशित करें', 'आपके उसी QR पर ग्राहक नई सूची देख सकते हैं।'],
      ]
    : [
        [
          'Add your medicines',
          'Add one medicine at a time or upload your list from Marg or Excel. Try the example here with four medicines.',
        ],
        [
          'Check what changed',
          'Check what came in and what ran out. If a medicine is missing from the new file, check before you remove it.',
        ],
        [
          'Share your website',
          'Your counter QR stays the same. Customers see the new list, the update date and how to reach you.',
        ],
      ]
  return (
    <section id="how" className="walk">
      <div className="wrap block split">
        <div>
          <p className="eyebrow">{h ? 'कैसे काम करता है' : 'How it works'}</p>
          <h2>{h ? 'दवाओं की सूची कैसे डालें?' : 'How do I update my medicine list?'}</h2>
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
          <Link className="walkLink" href={'/' + lang + '/guides/stock-import'}>
            {h ? 'फ़ाइल डालना सीखें' : 'See how to upload a file'} <ArrowRight size={18} />
          </Link>
        </div>
        <div className="mini">
          <div className="row">
            <FileSpreadsheet color="#157654" size={22} />
            <b>stock.xlsx</b>
            <small>{h ? 'उदाहरण' : 'Try it here'}</small>
          </div>
          <div aria-live="polite">
            <div className="minitable" key={s}>
              <div>
                <span>{h ? 'दवा' : 'Medicine'}</span>
                <span>
                  {
                    [
                      h ? 'मात्रा' : 'Quantity',
                      h ? 'बदलाव' : 'Change',
                      h ? 'उपलब्धता' : 'Availability',
                    ][s]
                  }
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
          </div>
          {s < 2 ? (
            <button className="btn" onClick={() => set(s + 1)}>
              {s === 0
                ? h
                  ? 'बदलाव देखें'
                  : 'Review changes'
                : h
                  ? 'उदाहरण अपडेट करें'
                  : 'See what customers see'}
              <ArrowRight size={17} />
            </button>
          ) : (
            <div className="row">
              <Link className="btn" href={'/' + lang + '/store/sample/medicines'}>
                {h ? 'डेमो खोलें' : 'View sample list'}
                <ArrowRight size={17} />
              </Link>
              <button onClick={() => set(0)} aria-label={h ? 'फिर से देखें' : 'Reset example'}>
                <RotateCcw />
              </button>
            </div>
          )}
        </div>
      </div>
    </section>
  )
}
