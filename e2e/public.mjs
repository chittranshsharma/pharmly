import { chromium } from 'playwright'
import assert from 'node:assert/strict'
const baseURL = 'http://localhost:3000'
const browser = await chromium.launch()
const page = await browser.newPage({ baseURL, reducedMotion: 'reduce' })
const errors = []
page.on('pageerror', (e) => errors.push(e.message))
page.on('console', (msg) => {
  if (msg.type() === 'error') errors.push(msg.text().slice(0, 120))
})
try {
  for (const lang of ['en', 'hi']) {
    for (const route of [
      '',
      '/pricing',
      '/register',
      '/guides',
      '/store/sample',
      '/store/sample/medicines',
      '/contact',
      '/districts',
      '/guides/weekly-stock-check',
    ]) {
      const path = '/' + lang + route
      const r = await page.goto(path)
      assert.equal(r.status(), 200, path)
      if (['', '/pricing', '/contact', '/guides', '/register'].includes(route)) {
        const number = (process.env.SUPPORT_NUMBER || '').replace(/\D/g, '') || '918081138435'
        assert(
          await page.locator('a[href="tel:+' + number + '"]').count(),
          'Missing call link on ' + path,
        )
        const chats = await page
          .locator('a[href^="https://wa.me/"]')
          .evaluateAll((links) => links.map((a) => a.href))
        assert(chats.length, 'Missing WhatsApp on ' + path)
        for (const href of chats) {
          const url = new URL(href)
          assert.equal(url.pathname, '/' + number)
          assert.match(
            url.searchParams.get('text'),
            lang === 'hi' ? /[\u0900-\u097F]/ : /pharmacy/i,
          )
        }
      }
      if (route.startsWith('/store/')) {
        assert.equal(await page.locator('a[href*="8081138435"]').count(), 0)
      }
      if (['', '/pricing', '/contact'].includes(route)) {
        assert.equal(await page.locator('h1').count(), 1)
        assert(await page.locator('h1').isVisible())
        assert.equal(
          await page.locator('link[rel="canonical"]').getAttribute('href'),
          baseURL + path,
        )
        for (const language of ['hi-IN', 'en-IN', 'x-default']) {
          const slug = language === 'hi-IN' ? '/hi' : '/en'
          assert.equal(
            await page.locator('link[hreflang="' + language + '"]').getAttribute('href'),
            baseURL + slug + route,
          )
        }
        assert.equal(
          await page.locator('meta[property="og:image"]').getAttribute('content'),
          baseURL + '/share.jpg',
        )
        const schema = await page
          .locator('script[type="application/ld+json"]')
          .evaluateAll((tags) => tags.flatMap((t) => JSON.parse(t.textContent)['@graph']))
        assert(
          schema.some(
            (node) =>
              node['@type'] === 'Organization' && node.contactPoint.telephone.startsWith('+'),
          ),
        )
        if (route !== '/contact') {
          const app = schema.find((node) => node['@type'] === 'WebApplication')
          assert.deepEqual(
            app.offers.map((o) => o.price),
            [1499, 2999, 4999],
          )
        }
      }
      await page.evaluate(() => document.fonts.ready)
      for (const width of [1440, 768, 390, 320]) {
        await page.setViewportSize({ width, height: 900 })
        await page.evaluate(
          () => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))),
        )
        if (!route) {
          const qr = page.locator('.sampleSign img')
          assert(
            await qr.evaluate(
              (img) =>
                img.naturalWidth === 4 * img.clientWidth && img.clientWidth === img.clientHeight,
            ),
            'QR scaling at ' + width,
          )
          const chat = page.locator('header a[href^="https://wa.me/"]')
          const box = await chat.boundingBox()
          assert(
            box && box.width >= 110 && box.height >= 44 && box.y + box.height <= 900,
            'Chat not visible ' + path + width,
          )
          assert(
            await chat.evaluate((a) => {
              const r = a.getBoundingClientRect()
              return a.contains(document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2))
            }),
          )
        }
        const overflow = await page.evaluate(
          () => document.documentElement.scrollWidth - window.innerWidth,
        )
        if (overflow > 1) errors.push(path + ' @' + width + ' overflow: ' + overflow)
        if (
          process.env.PHARMLY_SHOTS &&
          ['', '/register', '/store/sample', '/pricing'].includes(route) &&
          [320, 1440, 390].includes(width)
        )
          await page.screenshot({
            path:
              process.env.PHARMLY_SHOTS + '/' + lang + route.replaceAll('/', '-') + width + '.png',
          })
      }
      if (!route) {
        await page.keyboard.press('Tab')
        assert(await page.locator('.skip').evaluate((e) => e === document.activeElement))
      }
    }
    for (const route of [
      'about',
      'privacy',
      'terms',
      'refunds',
      'delivery',
      'fsda',
      'districts/lucknow',
      'login',
      'recover',
      'store/sample/contact',
    ]) {
      const r = await page.request.get('/' + lang + '/' + route)
      assert.equal(r.status(), 200, route)
    }
  }
  assert.deepEqual(errors, [])
  console.log(
    'Public checks passed. 72 viewport checks, 20 secondary routes, keyboard skip link, no browser errors.',
  )
} finally {
  await browser.close()
}
