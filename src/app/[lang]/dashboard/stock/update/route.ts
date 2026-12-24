import { randomBytes } from 'node:crypto'
import { z } from 'zod'
import { assertOrigin, current } from '@/lib/auth'
import { change } from '@/lib/db'
import { plans, type Shop } from '@/lib/model'
import { getShop, updateShop, rate } from '@/lib/shops'
import {
  MAX_BYTES,
  StockError,
  fields,
  manual,
  parseStock,
  recheck,
  threshold,
  writable,
} from '@/lib/stock'
import {
  digest,
  headings,
  inventory,
  ownerScope,
  publish,
  readStock,
  shape,
  signPreview,
} from '@/lib/stock-server'

export const runtime = 'nodejs'
const index = z.int().min(-1).max(127)
const mapping = z.strictObject({
  row: z.int().min(0).max(24),
  name: index,
  strength: index,
  pack: index,
  maker: index,
  qty: index,
  ptr: index,
  ptc: index,
})
const preview = z.strictObject({
  version: z.int().nonnegative(),
  expires: z.int().positive(),
  signature: z.string().regex(/^[a-f0-9]{64}$/),
})
const reply = (value: object, status = 200) =>
  new Response(new Blob([JSON.stringify(value)]).stream(), {
    status,
    headers: { 'Content-Type': 'application/json', 'Cache-Control': 'private, no-store' },
  })
const fail = (error: string, status = 400) => reply({ error }, status)

export async function POST(request: Request) {
  try {
    await assertOrigin()
  } catch {
    return fail('session', 403)
  }
  try {
    const user = await current()
    if (!user || user.role === 'ops') return fail('session', 401)
    const size = Number(request.headers.get('content-length'))
    if (size > MAX_BYTES + 32768) return fail('size', 413)
    if (!(await rate('stock:' + user.id, 60, 60000))) return fail('busy', 429)
    if (!request.headers.get('content-type')?.startsWith('multipart/form-data;') || !request.body)
      return fail('invalid')
    const stream = request.body.getReader()
    const chunks: Uint8Array<ArrayBuffer>[] = []
    let read = 0
    for (;;) {
      const { done, value } = await stream.read()
      if (done) break
      if ((read += value.length) > MAX_BYTES + 32768) {
        await stream.cancel()
        return fail('size', 413)
      }
      chunks.push(new Uint8Array(value))
    }
    const data = await new Response(new Blob(chunks), {
      headers: { 'content-type': request.headers.get('content-type')! },
    }).formData()
    function get(name: string) {
      const value = data.get(name) ?? ''
      if (typeof value !== 'string' || value.length > 2048) throw new StockError('invalid')
      return value
    }
    const action = get('action'),
      shop = await getShop(user.shopId)
    if (get('scope') !== ownerScope(shop, user.id)) return fail('session', 403)
    if (!writable(shop)) return fail('locked', 403)
    const save = async (fn: (current: Shop) => Shop) => {
      const active = await current()
      if (!active || active.id !== user.id || active.shopId !== shop.id) return fail('session', 403)
      const updated = await updateShop(user.shopId, (s) => {
        if (active.role === 'staff' && s.tier !== 'Premium') throw new StockError('locked')
        return fn(s)
      })
      return reply({ inventory: inventory(updated, user.id) })
    }
    // One short-lived prefix per actor keeps each serverless request below 4 MB.
    const partKey = 'upload:' + ownerScope(shop, user.id)
    type Part = { id: string; until: number; data: string }
    if (action === 'segment') {
      const file = data.get('file')
      if (!(file instanceof File) || !file.size || file.size > 2 * 1024 * 1024) return fail('size', 413)
      const id = randomBytes(16).toString('hex')
      const bytes = Buffer.from(await file.arrayBuffer()).toString('base64')
      await change<Part>(partKey, () => ({ id, until: Date.now() + 120000, data: bytes }))
      return reply({ id })
    }
    const ack = get('ack') === 'yes'
    if (['columns', 'review', 'publish'].includes(action)) {
      const last = data.get('file')
      if (!(last instanceof File)) return fail('type')
      let file = last
      const segment = get('segment')
      if (segment) {
        let encoded = ''
        await change<Part>(partKey, (part) => {
          if (!part || part.id !== segment) return part
          if (part.until > Date.now()) encoded = part.data
          return null
        })
        if (!encoded) return fail('retry', 409)
        file = new File([Buffer.from(encoded, 'base64'), last], last.name)
        if (file.size > MAX_BYTES) return fail('size', 413)
      }
      const sheet = await readStock(file)
      if (action === 'columns') return reply(headings(sheet, shop.mapping))
      const map = mapping.parse(JSON.parse(get('map')))
      const items = parseStock(sheet, map, plans[shop.tier].limit)
      const fileHash = digest(new Uint8Array(await file.arrayBuffer()))
      const key = await change<string>(
        'private:stock-preview',
        (s) => s || randomBytes(32).toString('hex'),
      )
      if (!key) return fail('retry', 503)
      if (action === 'review')
        return reply({
          items,
          token: signPreview(shop, user.id, items, map, fileHash, key),
          inventory: inventory(shop, user.id),
        })
      const token = preview.parse(JSON.parse(get('token')))
      if (get('confirm') !== 'yes') return fail('invalid')
      return await save((s) => {
        const updated = publish(s, user.id, items, map, fileHash, key, token, ack)
        if (s === updated) return s
        const id = shape(sheet[map.row])
        const other = Object.entries(s.mapping || {})
          .filter(([k]) => k !== id)
          .slice(-9)
        return {
          ...updated,
          mapping: { ...Object.fromEntries(other), [id]: JSON.stringify(map) },
        }
      })
    }
    const version = z
      .string()
      .regex(/^\d{1,12}$/)
      .transform(Number)
      .parse(get('version'))
    const itemKey = get('key')
    if (action === 'manual')
      return await save((s) =>
        manual(s, Object.fromEntries(fields.map((f) => [f, get(f)])), itemKey, version),
      )
    if (action === 'remove' && ack) return await save((s) => manual(s, null, itemKey, version))
    if (action === 'recheck' && ack) return await save((s) => recheck(s, version))
    if (action === 'threshold') return await save((s) => threshold(s, get('low')))
    return fail('invalid')
  } catch (error) {
    if (error instanceof StockError)
      return reply(
        { error: error.message, row: error.row, field: error.field },
        error.message === 'stale' ? 409 : 400,
      )
    if (error instanceof z.ZodError || error instanceof SyntaxError) return fail('invalid')
    return fail('retry', 503)
  }
}
