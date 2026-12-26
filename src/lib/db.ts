import { mkdirSync } from 'node:fs'
import { DatabaseSync } from 'node:sqlite'
import postgres from 'postgres'
export const local =
  process.env.PHARMLY_LOCAL === '1' && !process.env.VERCEL && !process.env.DATABASE_URL
const state = globalThis as typeof globalThis & {
  pharmDb?: DatabaseSync
  pharmSql?: ReturnType<typeof postgres>
}
function sqlite() {
  if (!local) throw Error('Local mode disabled')
  if (!state.pharmDb) {
    mkdirSync('.data', { recursive: true })
    const db = new DatabaseSync(process.env.VITEST ? ':memory:' : '.data/pharmly.sqlite')
    db.exec(
      'pragma busy_timeout=5000; pragma journal_mode=WAL; create table if not exists records (key text primary key,body text not null)',
    )
    state.pharmDb = db
  }
  return state.pharmDb
}
function sql() {
  const url = process.env.DATABASE_URL
  if (!url) throw Error('Configure DATABASE_URL and apply db/schema.sql')
  return (state.pharmSql ??= postgres(url, { max: 4, prepare: false, idle_timeout: 15 }))
}
export async function read<T>(key: string): Promise<T | null> {
  const row = local
    ? sqlite().prepare('select body from records where key=?').get(key)
    : (await sql()`select body from pharmly_data where key=${key}`)[0]
  return row ? JSON.parse(String(row.body)) : null
}
export async function memberCount(): Promise<number> {
  if (local) {
    const row = sqlite().prepare("select count(*) as n from records where substr(key,1,7)='member:'").get() as { n: number }
    return Number(row.n)
  }
  const [row] = await sql()`select count(*) as n from pharmly_data where starts_with(key,'member:')`
  return Number(row.n)
}
export async function list<T>(prefix: string): Promise<{ key: string; value: T }[]> {
  if (!prefix) throw Error('Prefix required')
  const rows = local
    ? sqlite()
        .prepare('select key,body from records where substr(key,1,length(?))=?')
        .all(prefix, prefix)
    : await sql()`select key,body from pharmly_data where starts_with(key,${prefix})`
  return rows.map((r) => ({ key: String(r.key), value: JSON.parse(String(r.body)) }))
}
export async function change<T>(key: string, fn: (old: T | null) => T | null): Promise<T | null> {
  if (local) {
    const db = sqlite()
    db.exec('begin immediate')
    try {
      const r = db.prepare('select body from records where key=?').get(key)
      const x = fn(r ? JSON.parse(String(r.body)) : null)
      if (x === null) db.prepare('delete from records where key=?').run(key)
      else db.prepare('insert or replace into records values(?,?)').run(key, JSON.stringify(x))
      db.exec('commit')
      return x
    } catch (e) {
      db.exec('rollback')
      throw e
    }
  }
  const result = await sql().begin(async (tx) => {
    await tx`select pg_advisory_xact_lock(hashtextextended(${key},0))`
    const [row] = await tx`select body from pharmly_data where key=${key}`
    const x = fn(row ? JSON.parse(row.body) : null)
    if (x === null) await tx`delete from pharmly_data where key=${key}`
    else
      await tx`insert into pharmly_data(key,body) values(${key},${JSON.stringify(x)}) on conflict(key) do update set body=excluded.body`
    return { x }
  })
  return result.x as T | null
}
export async function write(key: string, value: unknown) {
  await change(key, () => value)
}
export async function remove(key: string) {
  await change(key, () => null)
}
