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
      await page.evaluate(() => document.fonts.ready)
      for (const width of [1440, 768, 390, 320]) {
        await page.setViewportSize({ width, height: 900 })
        await page.evaluate(
          () => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))),
        )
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
            path: process.env.PHARMLY_SHOTS + '/' + lang + route.replaceAll('/', '-') + width + '.png',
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
