import { Download, ExternalLink } from 'lucide-react'
import { ownerShop } from '@/lib/storeOwner'
import { local } from '@/lib/shops'
import { posterCode, Poster } from './Poster'
import Print from './Print'

export default async function QR({ params }: { params: Promise<{ lang: string }> }) {
  const { lang } = await params
  const hi = lang === 'hi'
  const shop = await ownerShop(lang)
  const code = await posterCode(shop, hi)
  return (
    <div className="stack">
      <div className="stack no-print">
        <h1>{hi ? 'QR कोड और पोस्टर' : 'QR code & poster'}</h1>
        {!code ? (
          <div className="panel stack">
            <p>
              {hi
                ? 'QR कोड और पोस्टर दुकान प्रकाशित होने के बाद ही मिलते हैं।'
                : 'QR codes and posters are available when your store is live.'}
            </p>
            <a className="btn" href={'/' + lang + '/dashboard'}>
              {hi ? 'दुकान की स्थिति देखें' : 'Check store status'}
            </a>
          </div>
        ) : (
          <>
            <p>
              {hi
                ? 'कोड स्कैन करके पता जाँचें। फिर A4 पोस्टर प्रिंट करें या PDF में सहेजें।'
                : 'Scan to check the address before printing. Print on A4 or choose Save as PDF.'}
            </p>
            {(local || !process.env.SITE_URL) && (
              <p className="notice">
                {hi
                  ? 'यह परीक्षण कोड केवल इसी कंप्यूटर पर काम करता है। ग्राहकों को न दें।'
                  : 'This local test code opens on this computer only. Don’t distribute it to customers.'}
              </p>
            )}
            <div className="row">
              <a className="btn" href={code.png} download={shop.slug + '-' + lang + '-qr.png'}>
                <Download size={17} />
                {hi ? 'QR डाउनलोड करें' : 'Download QR'} · PNG
              </a>
              <Print hi={hi} />
              <a className="btn secondary" href={code.url} target="_blank" rel="noreferrer">
                {hi ? 'दुकान खोलें' : 'Open store'}
                <ExternalLink size={17} />
              </a>
            </div>
          </>
        )}
      </div>
      {code && <Poster shop={shop} code={code} hi={hi} local={local || !process.env.SITE_URL} />}
    </div>
  )
}
