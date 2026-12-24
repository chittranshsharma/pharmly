import type { Lang } from '@/lib/model'

export const words = (lang: Lang) => (en: string, hi: string) => (lang === 'hi' ? hi : en)
export function labels(lang: Lang) {
  const t = words(lang)
  const fields = {
    name: t('Medicine name', 'दवा का नाम'),
    strength: t('Strength', 'स्ट्रेंथ'),
    pack: t('Pack', 'पैक'),
    maker: t('Manufacturer', 'निर्माता'),
    qty: t('Quantity', 'मात्रा'),
    ptr: t('PTR · Purchase price (₹)', 'PTR · खरीद मूल्य (₹)'),
    ptc: t('PTC · Sale price (₹)', 'PTC · बिक्री मूल्य (₹)'),
  }
  const errors: Record<string, string> = {
    size: t('Choose a file up to 5 MB.', '5 MB तक की फ़ाइल चुनें।'),
    type: t('Select an XLSX, XLS or CSV file.', 'XLSX, XLS या CSV फ़ाइल चुनें।'),
    empty: t(
      'No medicines found. Check the headings and medicine name column. The list cannot be empty.',
      'कोई दवा नहीं मिली। शीर्षक और नाम का कॉलम जाँचें। सूची खाली नहीं हो सकती।',
    ),
    header: t(
      'Place your column headings within the first 25 rows of the first sheet.',
      'पहली शीट की पहली 25 पंक्तियों में कॉलम के शीर्षक रखें।',
    ),
    expansion: t(
      'This workbook is too large when opened. Keep up to 128 columns and 800,000 cells. Try a CSV export.',
      'खुलने पर फ़ाइल बहुत बड़ी है। अधिकतम 128 कॉलम और 8,00,000 सेल रखें। CSV आज़माएँ।',
    ),
    corrupt: t(
      'Could not read this file. Save it as a new workbook or UTF-8 CSV and try again.',
      'फ़ाइल पढ़ी नहीं जा सकी। नई Excel फ़ाइल या UTF-8 CSV बनाकर पुनः प्रयास करें।',
    ),
    formula: t(
      'Remove formulas, errors, macros and external links. Paste the values into a new file.',
      'फ़ॉर्मूले, त्रुटियाँ, मैक्रो और बाहरी लिंक हटाएँ। केवल मान नई फ़ाइल में पेस्ट करें।',
    ),
    rows: t(
      'Use at most 20,000 product rows. Remove unnecessary lines or totals.',
      'अधिकतम 20,000 दवा पंक्तियाँ रखें। अनावश्यक पंक्तियाँ और कुल हटाएँ।',
    ),
    timeout: t(
      'This file took too long to read. Remove extra sheets or save as CSV.',
      'फ़ाइल पढ़ने में समय अधिक लगा। अतिरिक्त शीट हटाएँ या CSV में सहेजें।',
    ),
    busy: t(
      'Too many requests. Wait a minute and try again.',
      'बहुत सारे अनुरोध हैं। एक मिनट बाद फिर कोशिश करें।',
    ),
    mapping: t(
      'Choose a medicine name column and use each column only once.',
      'दवा के नाम का कॉलम चुनें। हर कॉलम केवल एक बार चुनें।',
    ),
    name: t('Enter a medicine name or remove this empty row.', 'दवा का नाम लिखें या यह खाली पंक्ति हटाएँ।'),
    qty: t(
      'Use a whole number from 0 to 999,999,999. Leave blank for unknown.',
      '0 से 99,99,99,999 तक पूर्ण संख्या लिखें। अज्ञात के लिए खाली छोड़ें।',
    ),
    price: t(
      'Enter a non-negative rupee amount with up to eight digits and two decimal places.',
      'रुपये में शून्य या अधिक राशि लिखें। अधिकतम आठ अंक और दो दशमलव स्थान रखें।',
    ),
    text: t(
      'Check the text for unusual symbols or shorten the value.',
      'असामान्य चिह्न हटाएँ या विवरण छोटा करें।',
    ),
    limit: t(
      'This list exceeds your plan limit. Reduce the list or change plans.',
      'यह सूची आपकी योजना की सीमा से बड़ी है। सूची छोटी करें या योजना बदलें।',
    ),
    duplicate: t(
      'Repeated medicine. Check the pack and manufacturer, enter both quantities and use matching prices, or combine the rows yourself.',
      'दवा दोहराई गई है। पैक और निर्माता जाँचें, दोनों मात्राएँ और एक जैसे मूल्य लिखें या पंक्तियाँ खुद जोड़ें।',
    ),
    exists: t(
      'This medicine, pack and manufacturer are already listed. Edit the existing entry.',
      'इस नाम, पैक और निर्माता वाली दवा सूची में है। उसी प्रविष्टि को बदलें।',
    ),
    threshold: t('Enter a whole number from 0 to 999,999.', '0 से 9,99,999 तक पूर्ण संख्या लिखें।'),
    ack: t('Confirm the removals to continue.', 'आगे बढ़ने के लिए दवाएँ हटाने की पुष्टि करें।'),
    session: t(
      'Your session changed. Sign in again before continuing.',
      'आपका सत्र बदल गया है। फिर से साइन इन करें।',
    ),
    stale: t(
      'The stock or store settings changed, or the preview expired. Check the latest list before saving.',
      'स्टॉक या दुकान की सेटिंग बदली है या पूर्वावलोकन की अवधि समाप्त हुई है। सहेजने से पहले नई सूची जाँचें।',
    ),
    locked: t(
      'Stock changes are paused. Check the plan and shop status.',
      'स्टॉक में बदलाव रुके हैं। योजना और दुकान की स्थिति जाँचें।',
    ),
    invalid: t('Check your entries and try again.', 'अपनी प्रविष्टियाँ जाँचें और फिर कोशिश करें।'),
    retry: t(
      'Could not confirm the update. Check your connection and refresh the list before trying again.',
      'अपडेट की पुष्टि नहीं हुई। कनेक्शन जाँचें और फिर से प्रयास करने से पहले सूची रीफ़्रेश करें।',
    ),
  }
  return { fields, errors }
}
export const date = (ts: number, lang: Lang, time = false) =>
  new Intl.DateTimeFormat(lang + '-IN', {
    timeZone: 'Asia/Kolkata',
    dateStyle: 'medium',
    ...(time ? { timeStyle: 'short' } : {}),
  }).format(ts)
export function rupees(n?: number | null) {
  return n == null ? '' : (n / 100).toFixed(2)
}
