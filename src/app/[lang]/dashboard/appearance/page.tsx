import { ownerShop } from '@/lib/storeOwner'
import { defaultColor, eligibleLayout, isColor } from '@/lib/store'
import Controls from './Controls'

export default async function Appearance({ params }: { params: Promise<{ lang: string }> }) {
  const { lang } = await params
  const { tier, profile: p } = await ownerShop(lang)
  const hi = lang === 'hi'
  return (
    <div className="stack">
      <div className="row" style={{ justifyContent: 'space-between' }}>
        <h1>{hi ? 'दुकान का डिज़ाइन' : 'Store appearance'}</h1>
        <a className="btn secondary" href={'/' + lang + '/dashboard/preview'}>
          {hi ? 'पूर्वावलोकन देखें' : 'View preview'}
        </a>
      </div>
      <Controls
        hi={hi}
        tier={tier}
        initial={eligibleLayout(tier, p.layout)}
        color={tier !== 'Basic' && isColor(p.color) ? p.color : defaultColor}
      />
    </div>
  )
}
