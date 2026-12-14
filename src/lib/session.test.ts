import { describe, expect, it, vi } from 'vitest'

// session.ts imports next/headers, which only works inside a request. jwtExpiresAt doesn't need it.
vi.mock('next/headers', () => ({ cookies: vi.fn() }))
vi.mock('server-only', () => ({}))

import { jwtExpiresAt } from './session'

const b64url = (s: string) => Buffer.from(s).toString('base64url')

describe('jwtExpiresAt', () => {
  it('reads exp (epoch seconds) from the payload', () => {
    expect(jwtExpiresAt(`h.${b64url('{"exp":1797260000}')}.sig`)).toBe(1797260000)
  })
  it('throws on a token whose payload is not JSON', () => {
    expect(() => jwtExpiresAt('h.not-json.sig')).toThrow()
  })
  it('throws when exp is missing', () => {
    expect(() => jwtExpiresAt(`h.${b64url('{"sub":"x"}')}.sig`)).toThrow()
  })
})
