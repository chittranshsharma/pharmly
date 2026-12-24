import { plans, status, type Item, type Shop } from './model'

export const MAX_BYTES = 5 * 1024 * 1024
export const MAX_ROWS = 20000
export const fields = ['name', 'strength', 'pack', 'maker', 'qty', 'ptr', 'ptc'] as const
type Field = (typeof fields)[number]
export type Mapping = Record<Field | 'row', number>
export type StockInput = Partial<Record<Field, string>>
export class StockError extends Error {
  constructor(
    code: string,
    readonly row?: number,
    readonly field?: Field,
  ) {
    super(code)
  }
}
const synonyms: Record<Field, string[]> = {
  name: [
    'product',
    'product name',
    'item',
    'item name',
    'medicine',
    'medicine name',
    'name',
    'particulars',
    'description',
    'stock item',
    'item description',
    'दवा',
    'दवा का नाम',
    'नाम',
  ],
  strength: ['strength', 'dosage strength', 'potency', 'स्ट्रेंथ'],
  qty: [
    'quantity',
    'stock',
    'qty',
    'balance',
    'closing balance',
    'closing stock',
    'closing qty',
    'cl qty',
    'cl bal',
    'stock qty',
    'available quantity',
    'available qty',
    'मात्रा',
    'स्टॉक',
  ],
  pack: ['pack', 'pack size', 'packing', 'unit', 'units', 'uom', 'size', 'पैक', 'इकाई'],
  maker: [
    'company',
    'maker',
    'manufacturer',
    'company name',
    'manufacturer name',
    'mfr',
    'mfg',
    'brand',
    'कंपनी',
    'निर्माता',
  ],
  ptr: ['ptr', 'purchase rate', 'purchase price', 'cost', 'cost price', 'खरीद दर', 'खरीद मूल्य'],
  ptc: [
    'ptc',
    'sale rate',
    'sales rate',
    'sale price',
    'selling price',
    'selling rate',
    'विक्रय मूल्य',
    'बिक्री मूल्य',
  ],
}
const clean = (v: string) => v.trim().replace(/\s+/gu, ' ')
const normalize = (v: string) => clean(v).toLowerCase()
export function identity(item: Item) {
  return JSON.stringify([item.name, item.pack, item.maker].map(normalize))
}
function detect(heading: string[]) {
  const headers = heading.map((x) => normalize(x.replace(/[._:₹/-]+/g, ' ')))
  return Object.fromEntries(
    fields.map((f) => [f, headers.findIndex((v) => synonyms[f].includes(v))]),
  ) as Record<Field, number>
}
export function columns(sheet: string[][], row?: number): Mapping {
  if (row !== undefined) {
    if (!Number.isInteger(row) || row < 0 || row >= 25 || !sheet[row]?.length)
      throw new StockError('header')
    return { ...detect(sheet[row]), row }
  }
  let score = 0,
    best: Mapping | undefined
  sheet.slice(0, 25).forEach((h, row) => {
    const mapping = detect(h)
    const matches = fields.filter((f) => mapping[f] >= 0).length
    if (mapping.name >= 0 && matches > score) {
      score = matches
      best = { ...mapping, row }
    }
  })
  if (!best) throw new StockError('header')
  return best
}
export function money(v: string, field: 'ptr' | 'ptc', row?: number) {
  const value = v.trim().replace(/^₹\s*/, '')
  if (!v.trim()) return null
  if (!/^(?:\d{1,8}|\d{1,3}(?:,\d{2})*,\d{3})(?:\.\d{1,2})?$/.test(value))
    throw new StockError('price', row, field)
  const [whole, frac = ''] = value.replaceAll(',', '').split('.')
  if (whole.length > 8) throw new StockError('price', row, field)
  return Number(whole) * 100 + Number(frac.padEnd(2, '0'))
}
export function itemFrom(data: StockInput, row?: number): Item {
  const text = (k: Field, max: number) => {
    const v = clean(data[k] || '')
    if (/^[=+@-]|[\u0000-\u001f\u007f\u202a-\u202e]/u.test(v) || v.length > max)
      throw new StockError('text', row, k)
    return v
  }
  const name = text('name', 160)
  if (!name) throw new StockError('name', row, 'name')
  const strengthened = clean(name + ' ' + text('strength', 40))
  if (strengthened.length > 160) throw new StockError('text', row, 'name')
  const q = data.qty?.trim()
  if (q && !/^\d{1,9}(?:\.0+)?$/.test(q)) throw new StockError('qty', row, 'qty')
  return {
    name: strengthened,
    pack: text('pack', 80),
    maker: text('maker', 120),
    qty: q ? Number(q) : null,
    ptr: money(data.ptr || '', 'ptr', row),
    ptc: money(data.ptc || '', 'ptc', row),
  }
}
export function parseStock(sheet: string[][], map: Mapping, limit: number) {
  const head = sheet[map.row]
  if (!Number.isInteger(map.row) || map.row < 0 || map.row >= 25 || !head || map.name < 0)
    throw new StockError('mapping')
  const used = new Set<number>()
  for (const f of fields) {
    const n = map[f]
    if (n === -1) continue
    if (!Number.isInteger(n) || n < 0 || n >= head.length || used.has(n)) throw new StockError('mapping')
    used.add(n)
  }
  let count = 0
  const products = new Map<string, Item>()
  for (let i = map.row + 1; i < sheet.length; i++) {
    const values = sheet[i]
    if (!values.some((x) => x.trim())) continue
    const data: StockInput = {}
    for (const key of fields) data[key] = values[map[key]] || ''
    if (
      /^(?:(?:grand|sub)\s*)?totals?\s*:?$|^कुल\s*:?$/iu.test(
        data.name!.trim() || values.find((v) => v.trim())!.trim(),
      )
    )
      continue
    if (++count > MAX_ROWS) throw new StockError('rows')
    const item = itemFrom(data, i + 1),
      key = identity(item),
      existing = products.get(key)
    if (!existing) {
      products.set(key, item)
      if (products.size > limit) throw new StockError('limit')
    } else {
      if (
        !item.pack ||
        !item.maker ||
        item.qty === null ||
        existing.qty === null ||
        existing.ptr !== item.ptr ||
        existing.ptc !== item.ptc
      )
        throw new StockError('duplicate', i + 1)
      existing.qty += item.qty
      if (existing.qty > 999999999) throw new StockError('qty', i + 1, 'qty')
    }
  }
  if (!products.size) throw new StockError('empty')
  return Array.from(products.values())
}
export const incomplete = (x: Item) => x.ptr == null || x.ptc == null
export type ChangeKind = 'added' | 'removed' | 'out' | 'restored' | 'updated' | 'unknown' | 'unchanged'
export type Change = { before?: Item; after?: Item; kind: ChangeKind }
export function compare(previous: Item[], incoming: Item[]) {
  const old = new Map(previous.map((x) => [identity(x), x]))
  const changes: Change[] = []
  const counts: Record<ChangeKind, number> = {
    added: 0,
    removed: 0,
    out: 0,
    restored: 0,
    updated: 0,
    unknown: 0,
    unchanged: 0,
  }
  for (const after of incoming) {
    const key = identity(after),
      before = old.get(key)
    const kind: ChangeKind = !before
      ? 'added'
      : after.qty === 0 && before.qty !== 0
        ? 'out'
        : after.qty !== null && after.qty > 0 && before.qty === 0
          ? 'restored'
          : after.qty === null && before.qty !== null
            ? 'unknown'
            : before.qty !== after.qty ||
                (before.ptr ?? null) !== (after.ptr ?? null) ||
                (before.ptc ?? null) !== (after.ptc ?? null) ||
                before.name !== after.name ||
                before.pack !== after.pack ||
                before.maker !== after.maker
              ? 'updated'
              : 'unchanged'
    changes.push({ before, after, kind })
    counts[kind]++
    old.delete(key)
  }
  for (const before of old.values()) changes.push({ before, kind: 'removed' })
  counts.removed = old.size
  return { changes, counts }
}
export function writable(shop: Shop, now = Date.now()) {
  return shop.until > now && status(shop, now) !== 'held'
}
export function checkVersion(shop: Shop, version: number, now: number) {
  if (!writable(shop, now)) throw new StockError('locked')
  if (shop.version !== version) throw new StockError('stale')
}
export function stockHistory(shop: Shop, now = Date.now()) {
  return shop.history.filter((entry) => entry.date >= now - plans[shop.tier].history * 86400000)
}
export type EventKind = 'import' | 'edit' | 'add' | 'recheck' | 'remove'
export function record(shop: Shop, items: Item[], kind: EventKind, now: number, receipt?: string): Shop {
  if (items.length > plans[shop.tier].limit) throw new StockError('limit')
  const version = shop.version + 1
  const checked = ['import', 'recheck'].includes(kind) ? now : shop.checked
  const { counts } = compare(shop.items, items)
  const event = {
    date: now,
    summary: kind,
    version,
    total: items.length,
    added: counts.added,
    removed: counts.removed,
    changed: items.length - counts.added - counts.unchanged,
    receipt,
  }
  return {
    ...shop,
    version,
    checked,
    items,
    history: [event, ...stockHistory(shop, now)],
  }
}
export function manual(
  shop: Shop,
  data: StockInput | null,
  key: string,
  version: number,
  now = Date.now(),
) {
  checkVersion(shop, version, now)
  const index = key ? shop.items.findIndex((x) => identity(x) === key) : -1
  if (key && index < 0) throw new StockError('stale')
  const items = [...shop.items]
  if (data === null) {
    if (index < 0) throw new StockError('stale')
    if (items.length === 1) throw new StockError('empty')
    items.splice(index, 1)
    return record(shop, items, 'remove', now)
  }
  const item = itemFrom(data)
  if (items.some((v, i) => i !== index && identity(v) === identity(item))) throw new StockError('exists')
  if (index === -1) items.unshift(item)
  else items[index] = item
  return record(shop, items, key ? 'edit' : 'add', now)
}
export function recheck(shop: Shop, version: number, now = Date.now()) {
  checkVersion(shop, version, now)
  if (!shop.items.length) throw new StockError('empty')
  return record(shop, shop.items, 'recheck', now)
}
export function threshold(shop: Shop, value: string, now = Date.now()) {
  if (!writable(shop, now) || shop.tier !== 'Premium') throw new StockError('locked')
  if (!/^\d{1,6}$/.test(value)) throw new StockError('threshold')
  return { ...shop, low: Number(value) }
}
