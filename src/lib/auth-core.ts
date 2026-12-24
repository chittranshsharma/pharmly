import { createHmac, randomUUID, timingSafeEqual } from 'node:crypto'

export type Purpose = 'register' | 'recover'
export function normalize(value: string) {
  const phone = value
    .trim()
    .replace(/[\s()-]/g, '')
    .replace(/^(?:\+91|91)(?=\d{10}$)/, '')
  return /^[6-9]\d{9}$/.test(phone) ? phone : ''
}
export function challenge(
  purpose: Purpose,
  mobile: string,
  code: string,
  key: string,
  now = Date.now(),
) {
  const id = randomUUID()
  const hash = createHmac('sha256', key).update([purpose, mobile, id, code].join('/')).digest('hex')
  return { id, mobile, hash, purpose, until: now + 300000, left: 5 }
}
type Task = ReturnType<typeof challenge>
export function attempt(
  task: Task | null,
  purpose: Purpose,
  code: string,
  key: string,
  now = Date.now(),
): { ok: boolean; next: Task | null } {
  if (!task || task.until <= now || task.left <= 0) return { ok: false, next: null }
  const received = createHmac('sha256', key)
    .update([purpose, task.mobile, task.id, code].join('/'))
    .digest()
  const ok = task.purpose === purpose && timingSafeEqual(Buffer.from(task.hash, 'hex'), received)
  return { ok, next: ok || task.left <= 1 ? null : { ...task, left: task.left - 1 } }
}
export function liveSession(
  s: { until: number; generation: string },
  generation: string,
  now = Date.now(),
) {
  return s.until > now && s.generation === generation
}
