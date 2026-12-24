import { describe, it, expect } from 'vitest'
import { normalize, challenge, attempt, liveSession } from '../src/lib/auth-core'

describe('verification', () => {
  it('normalizes Indian mobiles only', () => {
    expect(normalize('+91 90000-00001')).toBe('9000000001')
    expect(normalize('5123456789')).toBe('')
    expect(normalize('abc9000000001')).toBe('')
  })
  const now = 1700000000000
  const task = challenge('register', '9000000001', '000001', 'synthetic-key', now)
  it('rejects expired, wrong purpose, wrong secret and replay', () => {
    expect(attempt(task, 'recover', '000001', 'synthetic-key', now).ok).toBe(false)
    expect(attempt(task, 'register', '000001', 'wrong-key', now).ok).toBe(false)
    expect(attempt(task, 'register', '000001', 'synthetic-key', now + 300000).ok).toBe(false)
    const success = attempt(task, 'register', '000001', 'synthetic-key', now + 1)
    expect(success.ok).toBe(true)
    expect(attempt(success.next, 'register', '000001', 'synthetic-key', now + 2).ok).toBe(false)
  })
  it('exhausts the fifth failed attempt', () => {
    let pending: typeof task | null = task
    for (let count = 0; count < 5; count++)
      pending = attempt(pending, 'register', '111111', 'synthetic-key', now).next
    expect(attempt(pending, 'register', '000001', 'synthetic-key', now).ok).toBe(false)
  })
  it('expires sessions and revokes previous generations', () => {
    expect(liveSession({ until: now + 1, generation: 'a' }, 'a', now)).toBe(true)
    expect(liveSession({ until: now, generation: 'a' }, 'a', now)).toBe(false)
    expect(liveSession({ until: now + 1, generation: 'a' }, 'b', now)).toBe(false)
  })
})
