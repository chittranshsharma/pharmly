'use client'
import { useActionState, useState } from 'react'
import { LockKeyhole } from 'lucide-react'
import { plans, type Tier } from '@/lib/model'
import { themes } from '@/lib/store'
import { save } from './save'
import styles from './design.module.css'

function Thumb({ layout, color }: { layout: number; color: string }) {
  const lines = [3, 2, 2, 5, 2, 3, 2, 4, 2, 2, 2, 2][layout]
  const inset = layout === 6 ? 25 : 8
  const split = [5, 8].includes(layout)
  const top = [25, 35, 34, 24, 26, 25, 35, 24, 28, 35, 34, 32][layout]
  const height = (56 - top) / lines
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 110 62"
      width="116"
      style={{
        background: '#f5f8ff',
        borderRadius: 6,
        border: '1px solid #dce3ed',
      }}
    >
      <rect width="110" height={layout === 6 ? 19 : 14} fill={color} />
      <rect x={layout === 6 ? 37 : 8} y="5" width="36" height="4" rx="1" fill="white" />
      {[1, 2, 9].includes(layout) && (
        <>
          <rect
            x="8"
            width={layout === 9 ? 45 : 94}
            y="17"
            height="9"
            rx="2"
            fill={color}
            opacity=".25"
          />
          {layout === 9 && (
            <rect x="57" width="45" y="17" height="9" rx="2" fill={color} opacity=".16" />
          )}
          {layout === 2 && <circle cx="15" cy="21.5" r="3" fill={color} />}
        </>
      )}
      <rect
        x={inset}
        y={top - 7}
        width={110 - 2 * inset}
        height="4"
        rx="1"
        fill={layout === 10 ? color : '#abd0ef'}
      />
      {layout === 5 && <rect x="70" y={top} width="32" height="31" fill={color} opacity=".24" />}
      {Array.from({ length: lines }, (_, i) => (
        <g key={i} transform={'translate(8,' + (top + i * height) + ')'}>
          {[4, 7, 8, 11].includes(layout) && (
            <rect
              width={layout === 8 ? 44 : 94}
              height={height - 2}
              rx="1"
              fill={color}
              opacity={layout === 7 && i % 2 ? 0.16 : 0.08}
            />
          )}
          {layout === 8 && (
            <rect x="49" width="45" height={height - 2} rx="1" fill={color} opacity=".12" />
          )}
          <rect
            x={layout === 11 ? 12 : 3}
            width={split ? 25 : 44}
            y={height / 2 - 2}
            height="2"
            rx="1"
            fill="#64758b"
          />
          <circle cx={split ? 38 : 88} cy={height / 2 - 1} r="1.55" fill="#076447" />
          {layout === 11 && <rect width="7" height={height - 2} fill={color} />}
        </g>
      ))}
    </svg>
  )
}

export default function Controls({
  hi,
  tier,
  initial,
  color,
}: {
  hi: boolean
  tier: Tier
  initial: number
  color: string
}) {
  const lang = hi ? 'hi' : 'en'
  const [state, submit, busy] = useActionState(save.bind(null, lang), '')
  const [accent, setAccent] = useState(color)
  const [selected, setSelected] = useState(initial)
  const [edited, setEdited] = useState(false)
  return (
    <form
      action={submit}
      className="stack"
      onChange={() => setEdited(true)}
      onSubmit={() => setEdited(false)}
    >
      <div className="panel stack">
        <div className="row" style={{ justifyContent: 'space-between' }}>
          <h2>{hi ? 'ब्रांड का रंग' : 'Brand colour'}</h2>
          {tier !== 'Basic' && (
            <label className={styles.color}>
              <input
                aria-label={hi ? 'ब्रांड का रंग' : 'Brand colour'}
                type="color"
                name="color"
                value={accent}
                onChange={(e) => setAccent(e.target.value)}
              />
              {accent.toUpperCase()}
            </label>
          )}
        </div>
        {tier === 'Basic' ? (
          <p className="muted">
            {hi
              ? 'Standard और Premium में अपना लोगो और रंग चुन सकते हैं।'
              : 'Custom colours and logos are available with Standard and Premium.'}
          </p>
        ) : (
          <div className="row">
            <a className="btn secondary" href={'/' + lang + '/dashboard/store'}>
              {hi ? 'लोगो बदलें' : 'Manage logo'}
            </a>
            <p className="muted">
              {tier === 'Premium'
                ? hi
                  ? 'दुकान पर Pharmly का नाम नहीं दिखेगा।'
                  : 'Pharmly branding is hidden on your store.'
                : hi
                  ? 'Premium में Pharmly का नाम हट जाता है।'
                  : 'Premium removes Pharmly branding.'}
            </p>
          </div>
        )}
      </div>
      <fieldset className={styles.choices}>
        <legend>{hi ? 'लेआउट चुनें' : 'Choose a layout'}</legend>
        <p className="muted">
          {hi ? 'आपके प्लान में उपलब्ध लेआउट' : 'Layouts included with'} · {tier} · {plans[tier].layouts}/12
        </p>
        <div className={styles.grid}>
          {themes.map(([en, h, detail, detailHi], i) => {
            const locked = i >= plans[tier].layouts
            return (
              <label className={styles.option} key={i} data-locked={locked}>
                <span>
                  <Thumb layout={i} color={locked ? '#8592a5' : accent} />
                  {locked ? (
                    <small>
                      <LockKeyhole size={14} aria-hidden="true" /> {i >= 6 ? 'Premium' : 'Standard'}
                    </small>
                  ) : (
                    <input
                      type="radio"
                      name="layout"
                      value={i}
                      checked={i === selected}
                      onChange={() => setSelected(i)}
                    />
                  )}
                </span>
                <strong>{hi ? h : en}</strong>
                <span className="muted">{hi ? detailHi : detail}</span>
              </label>
            )
          })}
        </div>
      </fieldset>
      <div className={styles.save}>
        <div className="row">
          <button type="submit" className="btn" disabled={busy}>
            {busy ? (hi ? 'सहेज रहे हैं…' : 'Saving…') : hi ? 'डिज़ाइन सहेजें' : 'Save design'}
          </button>
          {tier !== 'Premium' && (
            <a className="btn secondary" href={'/' + lang + '/dashboard/plan'}>
              {hi ? 'प्लान देखें' : 'View plans'}
            </a>
          )}
        </div>
        {!edited && state === 'saved' && (
          <p role="status">
            {hi ? 'सहेज लिया।' : 'Design saved.'}{' '}
            <a style={{ textDecoration: 'underline' }} href={'/' + lang + '/dashboard/preview'}>
              {hi ? 'पूर्वावलोकन देखें' : 'View preview'}
            </a>
          </p>
        )}
        {!edited && state === 'error' && (
          <p role="alert" className="error">
            {hi
              ? 'डिज़ाइन सहेजा नहीं गया। अपना प्लान जाँचें और दोबारा कोशिश करें।'
              : 'Couldn’t save the design. Check your plan and try again.'}
          </p>
        )}
      </div>
    </form>
  )
}
