import { read } from '@/lib/db'
import { aggregate, canRead, countKey, type Counts } from '@/lib/storeMetrics'
import { ownerShop } from '@/lib/storeOwner'

export default async function Analytics({ params }: { params: Promise<{ lang: string }> }) {
  const { lang } = await params
  const hi = lang === 'hi'
  const s = await ownerShop(lang)
  const enabled = canRead(s)
  const stats = aggregate(enabled ? await read<Counts>(countKey(s.id)) : null, s)
  const upgrade = (
    <a className="btn secondary" href={'/' + lang + '/dashboard/plan'}>
      {hi ? 'प्लान देखें' : 'View plans'}
    </a>
  )
  return (
    <div className="stack">
      <h1>{hi ? 'दुकान पर विज़िट' : 'Store visits'}</h1>
      {!enabled ? (
        <div className="panel stack">
          <p>
            {hi
              ? 'विज़िट देखने के लिए सक्रिय Standard या Premium प्लान चाहिए।'
              : 'Visit counts require an active Standard or Premium plan.'}
          </p>
          {upgrade}
        </div>
      ) : (
        <>
          <div
            style={{
              display: 'grid',
              gap: 16,
              gridTemplateColumns: 'repeat(auto-fit,minmax(min(160px,100%),1fr))',
            }}
          >
            {[
              [hi ? 'आज' : 'Today', stats.today],
              [hi ? 'पिछले 7 दिन' : 'Last 7 days', stats.week],
              [hi ? 'पिछले 30 दिन' : 'Last 30 days', stats.visits],
            ].map(([label, count]) => (
              <div key={label} className="panel">
                <p className="muted">{label}</p>
                <strong style={{ fontSize: '2rem' }}>{count.toLocaleString('en-IN')}</strong>
              </div>
            ))}
          </div>
          <p className="muted">
            {hi
              ? 'प्रति ब्राउज़र टैब में दिन में एक बार गिनती होती है। एक ही व्यक्ति कई बार गिना जा सकता है। समय भारतीय मानक समय के अनुसार है।'
              : 'We count a public visit once per browser tab per day in India time. A person using several tabs can count more than once.'}
          </p>
          <section className="panel stack">
            <h2>{hi ? 'खोज में मिली दवाएँ' : 'Medicines found in searches'}</h2>
            {s.tier !== 'Premium' ? (
              <>
                <p>
                  {hi ? 'यह रिपोर्ट Premium प्लान में मिलती है।' : 'This report is available on Premium.'}
                </p>
                {upgrade}
              </>
            ) : (
              <>
                <p className="muted">
                  {hi
                    ? 'पिछले 30 दिनों में एक ही नतीजे वाली खोजों की गिनती। कम से कम तीन बार मिली दवाएँ दिखाई जाती हैं। खोज में टाइप किया गया पाठ और ग्राहक की पहचान दर्ज नहीं होती।'
                    : 'Shows up to ten medicines with at least three single-result matches in the last 30 days. We count each medicine once per page load. We don’t store typed searches or visitor identities.'}
                </p>
                {!stats.top.length ? (
                  <p>{hi ? 'अभी पर्याप्त मिलान नहीं हैं।' : 'No medicines have enough matches yet.'}</p>
                ) : (
                  <ol style={{ paddingInlineStart: 22 }}>
                    {stats.top.map(({ item, count }, i) => (
                      <li key={i}>
                        <div
                          style={{
                            display: 'flex',
                            justifyContent: 'space-between',
                            gap: 16,
                            paddingBlock: 12,
                            overflowWrap: 'anywhere',
                            borderBottom: '1px solid var(--line)',
                          }}
                        >
                          <div>
                            <strong>{item.name}</strong>
                            <p className="muted">
                              {[item.pack, item.maker].filter(Boolean).join(' · ')}
                            </p>
                          </div>
                          <strong>{count}</strong>
                        </div>
                      </li>
                    ))}
                  </ol>
                )}
              </>
            )}
          </section>
        </>
      )}
    </div>
  )
}
