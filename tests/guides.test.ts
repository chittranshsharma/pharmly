import { renderToStaticMarkup } from 'react-dom/server'
import { it, expect } from 'vitest'
import Directory from '@/app/[lang]/(site)/guides/page'
import Guide, { generateMetadata } from '@/app/[lang]/(site)/guides/[slug]/page'
import { guides } from '@/lib/guides'
import { origin } from '@/lib/web'

function schema(html: string) {
  const script = html.match(/<script type="application\/ld\+json">(.*?)<\/script>/)
  expect(script).toBeTruthy()
  return JSON.parse(script![1])
}

it.each(['en', 'hi'] as const)(
  'renders localized guide discovery without JavaScript in %s',
  async (lang) => {
    const base = '/' + lang + '/guides'
    const html = renderToStaticMarkup(await Directory({ params: Promise.resolve({ lang }) }))
    const directory = schema(html)
    expect(directory['@type']).toBe('CollectionPage')
    expect(directory.mainEntity.itemListElement).toHaveLength(guides.length)
    for (const [index, guide] of guides.entries()) {
      const path = base + '/' + guide.slug
      expect(html).toContain('href="' + path + '"')
      expect(directory.mainEntity.itemListElement[index]).toMatchObject({
        name: guide[lang].title,
        position: index + 1,
        url: origin + path,
      })
      const params = Promise.resolve({ lang, slug: guide.slug })
      const metadata = await generateMetadata({ params })
      const article = renderToStaticMarkup(await Guide({ params }))
      const [details, crumbs] = schema(article)['@graph']
      expect(details).toMatchObject({
        '@type': 'Article',
        headline: metadata.title,
        description: metadata.description,
        url: origin + path,
        inLanguage: lang,
      })
      expect(article).toContain('<h1>' + guide[lang].title + '</h1>')
      expect(crumbs['@type']).toBe('BreadcrumbList')
      expect(crumbs.itemListElement.at(-1).item).toBe(details.url)
      const related = guides.filter((g) => article.includes('href="' + base + '/' + g.slug + '"'))
      expect(related).toHaveLength(2)
      expect(related).not.toContain(guide)
    }
  },
)
