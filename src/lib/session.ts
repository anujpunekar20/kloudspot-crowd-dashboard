import 'server-only'
import { cookies } from 'next/headers'

export const SESSION_COOKIE = 'session'

/** `exp` (epoch seconds) from a JWT payload. Decoding only: Kloudspot verifies the signature. */
export function jwtExpiresAt(token: string): number {
  const payload = JSON.parse(Buffer.from(token.split('.')[1] ?? '', 'base64url').toString())
  if (typeof payload.exp !== 'number') throw new Error('JWT has no exp')
  return payload.exp
}

/** Only callable from a server action or route handler (Next can't set cookies mid-render). */
export async function setSession(token: string): Promise<void> {
  ;(await cookies()).set(SESSION_COOKIE, token, {
    httpOnly: true, // page JavaScript (and so XSS) can't read it
    secure: process.env.NODE_ENV === 'production', // HTTPS only; localhost dev is plain http
    sameSite: 'lax', // not sent on cross-site POSTs (CSRF)
    path: '/',
    maxAge: Math.max(0, jwtExpiresAt(token) - Math.floor(Date.now() / 1000)), // dies with the JWT
  })
}

export async function getToken(): Promise<string | undefined> {
  return (await cookies()).get(SESSION_COOKIE)?.value
}

export async function clearSession(): Promise<void> {
  ;(await cookies()).delete(SESSION_COOKIE)
}
