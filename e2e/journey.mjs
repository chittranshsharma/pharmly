import { chromium } from 'playwright'
import assert from 'node:assert/strict'
import sharp from 'sharp'
import { randomInt, randomUUID } from 'node:crypto'
const url = 'http://localhost:3000'
const browser = await chromium.launch()
const page = await browser.newPage({ baseURL: url, viewport: { width: 1440, height: 900 } })
page.setDefaultTimeout(15000)
const errors = []
page.on('pageerror', (e) => errors.push(e.message))
const goto = async (path) => {
  const r = await page.goto(path)
  assert(r.ok(), path + ' ' + r.status())
  await page.waitForTimeout(550)
}
const field = (k) => page.locator('[name="' + k + '"]')
const btn = (name) => page.getByRole('button', { name, exact: typeof name === 'string' })
const snap = async (n) => {
  if (process.env.PHARMLY_SHOTS)
    await page.screenshot({ path: process.env.PHARMLY_SHOTS + '/' + n + '.png' })
}
const mobile = '6' + randomInt(100000000, 999999999)
const slug = 'sample-' + mobile
const password = randomUUID()
try {
  await goto('/en/register')
  await page.getByText(/Local test •/).waitFor()
  for (const [k, v] of Object.entries({ mobile, name: 'Demo owner', password, confirm: password }))
    await field(k).fill(v)
  await field('consent').check()
  await btn('Send WhatsApp code').click()
  const code = await page.locator('p:has-text("Local test inbox") strong').innerText()
  await field('code').fill(code)
  await btn('Verify and continue').click()
  await page.waitForURL('**/en/dashboard')
  await page
    .getByText(/Standard trial/)
    .first()
    .waitFor()
  console.log('Verified local trial')
  await snap('dashboard')
  await page.locator('.dashLead').getByRole('link', { name: 'Add store details' }).click()
  await page.waitForURL('**/en/dashboard/store')
  await field('name').fill('नमूना मेडिकल')
  await field('name').blur()
  assert.match(await field('slug').inputValue(), /^medical-store-[0-9a-f]{8}$/)
  await field('name').fill('Demo Pharmacy')
  assert.equal(await field('slug').inputValue(), 'demo-pharmacy')
  for (const [k, v] of Object.entries({
    name: 'Demo Pharmacy',
    slug,
    phone: mobile,
    address: 'Demo address',
    holder: 'Demo owner',
    number: 'TEST/123',
    expiry: '2035-09-10',
    pharmacist: 'Demo pharmacist',
    registration: 'DEMO/111',
    council: 'Sample Council',
  }))
    await field(k).fill(v)
  await field('district').selectOption('Lucknow')
  await field('photo').setInputFiles({
    name: 'example.png',
    mimeType: 'image/png',
    buffer: await sharp({ create: { width: 80, height: 80, channels: 3, background: '#1155ee' } })
      .png()
      .toBuffer(),
  })
  await field('consent').check()
  await field('slug').fill('sample')
  await btn('Save store details').click()
  await page.locator('form [role="alert"]').waitFor()
  assert.equal(await field('name').inputValue(), 'Demo Pharmacy')
  assert.equal(await field('photo').evaluate((input) => input.files.length), 1)
  await field('slug').fill(slug)
  await btn('Save store details').click()
  await btn('Publish website').waitFor()
  console.log('Profile saved')
  await page.getByRole('link', { name: 'Next, add medicines' }).click()
  await page.waitForURL('**/en/dashboard/stock')
  await page.locator('input[type=file]').setInputFiles('public/sample.csv')
  await btn(/Review changes/i).click()
  await btn(/Continue to confirmation/i).waitFor()
  await snap('preview')
  await btn(/Continue to confirmation/i).click()
  await btn(/Save 5/).click()
  await page.getByRole('status').first().waitFor()
  console.log('Stock saved')
  await goto('/en/dashboard/store')
  await btn('Publish website').click()
  await btn('Unpublish').waitFor()
  await goto('/en/store/' + slug + '/medicines')
  await page.locator('input').first().fill('ors powder')
  await page
    .getByText(/ORS powder/i)
    .last()
    .waitFor()
  await page.locator('input').first().fill('zzz-not-found')
  await page
    .getByText(/no match|not found|no medicines|couldn.t find/i)
    .first()
    .waitFor()
  console.log('Customer search passed')
  for (const p of ['qr', 'analytics', 'appearance', 'settings', 'preview', 'plan'])
    await goto('/en/dashboard/' + p)
  await page.locator('button[value="Premium"]').click()
  await page
    .getByText(/Premium annual/i)
    .first()
    .waitFor()
  console.log('Test payment passed')
  await goto('/en/dashboard/store')
  await btn('Unpublish').click()
  await btn('Publish website').waitFor()
  await goto('/hi/dashboard')
  await page.getByRole('button', { name: 'लॉग आउट' }).click()
  await page.waitForURL('**/hi/login')
  assert.deepEqual(errors, [])
  console.log('Owner journey passed')
} catch (e) {
  console.error(
    (await page.locator('body').innerText()).slice(-780).replace(/\d{6,}/g, '***'),
    errors,
  )
  await snap('failure')
  throw e
} finally {
  await browser.close()
}
