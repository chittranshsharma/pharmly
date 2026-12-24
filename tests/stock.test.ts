import { describe, expect, it } from 'vitest'
import * as XLSX from '@e965/xlsx'
import { newShop } from '../src/lib/model'
import {
  columns,
  parseStock,
  MAX_BYTES,
  compare,
  StockError,
  stockHistory,
  manual,
  identity,
} from '../src/lib/stock'
import { readStock, signPreview, publish } from '../src/lib/stock-server'

const sample = [
  ['Particulars', 'Closing Balance', 'Unit', 'Company', 'Purchase rate', 'Sale rate', 'MRP'],
  ['ABC 50 mg', '12', '10', 'Example', '1.01', '2', '10'],
]
const shop = newShop('shop-a')
const mapping = columns(sample)
const rows = parseStock(sample, mapping, 5000)
const now = Date.now()
const preview = signPreview(shop, 'owner-a', rows, mapping, 'filehash', 'key', now)
const save = (s = shop, ack = false, when = now) =>
  publish(s, 'owner-a', rows, mapping, 'filehash', 'key', preview, ack, when)
function workbook(ext: 'xls' | 'xlsx', formula = false) {
  const wb = XLSX.utils.book_new()
  const sheet = XLSX.utils.aoa_to_sheet(sample)
  if (formula) sheet.B2 = { t: 'n', f: '3+2', v: 5 }
  XLSX.utils.book_append_sheet(wb, sheet, 'List')
  XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet([['Ignore']]), 'Other')
  return new File([XLSX.write(wb, { bookType: ext, type: 'array' })], 'list.' + ext)
}
describe('private stock parser', () => {
  it.each(['xlsx', 'xls'] as const)('reads the first %s sheet only', async (ext) => {
    expect(await readStock(workbook(ext))).toEqual(sample)
  })
  it('reads CSV quoted fields and leading zeros', async () => {
    expect(await readStock(new File(['Name,Stock\n"ABC, 10mg",001'], 'list.csv'))).toEqual([
      ['Name', 'Stock'],
      ['ABC, 10mg', '001'],
    ])
  })
  it('rejects oversize, corrupt files and formulas', async () => {
    for (const file of [
      new File([new Uint8Array(MAX_BYTES + 1)], 'bad.csv'),
      new File(['junk'], 'bad.xls'),
      workbook('xlsx', true),
      new File(['Name\n=1+2'], 'bad.csv'),
    ])
      await expect(readStock(file)).rejects.toBeInstanceOf(StockError)
  })
  it('detects a title on row 25 only, skips totals and never auto maps MRP', () => {
    const title = Array.from({ length: 24 }, () => ['Stock report'])
    expect(columns([...title, ...sample]).row).toBe(24)
    expect(() => columns([...title, [''], ...sample])).toThrow('header')
    expect(columns([['Item', 'MRP']]).ptc).toBe(-1)
    expect(parseStock([...sample, ['Grand Total', '12']], mapping, 5000)).toEqual(rows)
  })
  it('preserves distinct products, combines known batches, stores integer paise', () => {
    const list = parseStock(
      [
        ...sample,
        ['abc  50 mg', '1', ...sample[1].slice(2)],
        ['ABC 50 mg', '0', '10', 'Other'],
        ['ABC 50 mg', '', '20', 'Example'],
        ['ABC 100 mg', '1', '10', 'Example'],
      ],
      mapping,
      5000,
    )
    expect(list).toHaveLength(4)
    expect(list[0]).toMatchObject({ qty: 13, ptr: 101, ptc: 200 })
    expect(list[1].qty).toBe(0)
    expect(list[2].qty).toBeNull()
  })
  it('rejects missing names, mixed quantities, ambiguous batches, bad money and conflicting prices', () => {
    for (const x of [
      ['', '1'],
      ['ABC 50 mg', '', '10', 'Example'],
      ['ABC 50 mg', '1', '10', 'Example', '5'],
      ['X', '-1'],
      ['X', '2', '', '', '1.007'],
    ])
      expect(() => parseStock([...sample, x], mapping, 5000)).toThrow()
    expect(() => parseStock([sample[0], ['A', '2'], ['A', '3']], mapping, 5000)).toThrow()
    expect(() => parseStock([sample[0]], mapping, 5000)).toThrow()
  })
  it('caps input and tier totals', () => {
    const data = [sample[0], ...Array.from({ length: 20000 }, (_, i) => ['Item ' + i])]
    expect(parseStock(data, mapping, 20000)).toHaveLength(20000)
    expect(() => parseStock(data, mapping, 5000)).toThrow('limit')
    expect(() => parseStock([...data, ['Extra']], mapping, 20000)).toThrow('rows')
  })
})
describe('versioned updates', () => {
  it('distinguishes availability changes from removals', () => {
    const before = Array.from({ length: 84 }, (_, i) => ({
      ...rows[0],
      name: String(i),
      qty: i,
    }))
    const after = before
      .slice(0, 82)
      .concat(before.slice(0, 5).map((item) => ({ ...item, name: item.name + ' new' })))
    after[0] = { ...after[0], qty: 2 }
    after[1] = { ...after[1], qty: 0 }
    expect(after).toHaveLength(87)
    expect(compare(before, after).counts).toMatchObject({
      added: 5,
      removed: 2,
      out: 1,
      restored: 1,
      unchanged: 80,
    })
  })
  it('never overwrites another shop, a held shop, or newer stock', () => {
    for (const s of [
      { ...shop, id: 'b' },
      { ...shop, held: true },
      { ...shop, closed: true },
      { ...shop, until: now },
      { ...shop, version: 1 },
    ])
      expect(() => save(s)).toThrow()
    expect(() => save(shop, false, now + 3600000)).toThrow()
    expect(() => publish(shop, 'owner-a', [], mapping, '', 'key', preview, true, now)).toThrow()
    expect(() => publish(shop, 'owner-a', rows, mapping, 'other', 'key', preview, true, now)).toThrow()
  })
  it('requires removal acknowledgement, supports replay, makes no in-place changes', () => {
    const s = { ...shop, items: [{ ...rows[0], name: 'Removed' }] }
    const token = signPreview(s, 'a', rows, mapping, 'data', 'key', now)
    const commit = (state: typeof shop, ack: boolean) =>
      publish(state, 'a', rows, mapping, 'data', 'key', token, ack, now)
    expect(() => commit(s, false)).toThrow('ack')
    const next = commit(s, true)
    expect(s.items[0].name).toBe('Removed')
    expect(commit(next, true)).toEqual(next)
    expect(next.version).toBe(1)
    expect(next.checked).toBe(now)
  })
  it('retains full check date on manual changes and restricts history by tier', () => {
    const s = save()
    const next = manual(s, { name: 'Other', qty: '0' }, '', s.version, now + 50)
    expect(next.items).toHaveLength(2)
    expect(next.checked).toBe(now)
    const edited = manual(
      next,
      { name: 'Other', qty: '3' },
      identity(next.items[0]),
      next.version,
      now + 100,
    )
    expect(edited.items[0].qty).toBe(3)
    expect(stockHistory({ ...edited, tier: 'Basic' }, now + 8 * 86400000)).toHaveLength(0)
    expect(stockHistory(edited, now + 8 * 86400000)).toHaveLength(3)
  })
})
