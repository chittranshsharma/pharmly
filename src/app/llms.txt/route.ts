import { guides } from '@/lib/guides'
import { origin } from '@/lib/web'

export function GET() {
  const links = (['en', 'hi'] as const).map((lang) => {
    const hi = lang === 'hi'
    const base = origin + '/' + lang
    return [
      hi ? '## हिंदी' : '## English',
      '',
      '- [Pharmly](' + base + ')',
      '- [' + (hi ? 'सालाना प्लान' : 'Annual pricing') + '](' + base + '/pricing)',
      '- [' + (hi ? 'संपर्क' : 'Enquiries') + '](' + base + '/contact)',
      '- [' +
        (hi ? 'Sunniva AI के बारे में' : 'About Sunniva AI and Pharmly') +
        '](' +
        base +
        '/about)',
      '- [' + (hi ? 'सेटअप गाइड' : 'Setup guides') + '](' + base + '/guides)',
      ...guides.map((g) => '- [' + g[lang].title + '](' + base + '/guides/' + g.slug + ')'),
    ].join('\n')
  })
  return new Response(
    [
      '# Pharmly by Sunniva AI',
      '> Pharmly helps independent and hospital pharmacies in Uttar Pradesh publish a bilingual website with a medicine list, contact details and a counter QR code. Shops update their own lists. Pharmly does not sell medicines or provide medical advice.',
      ...links,
    ].join('\n\n') + '\n',
    { headers: { 'Content-Type': 'text/plain; charset=utf-8', 'X-Robots-Tag': 'noindex' } },
  )
}
