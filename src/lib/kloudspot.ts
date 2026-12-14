import 'server-only'
import { redirect } from 'next/navigation'
import { getToken } from './session'

// Server-only client for Kloudspot's REST API (the BFF side). The browser never calls these URLs.
const API = process.env.KLOUDSPOT_API_URL

const TIMEOUT_MS = 25_000

/** The JWT on success, null on wrong credentials. Throws on anything else (network, 5xx). */
export async function login(email: string, password: string): Promise<string | null> {
  const res = await fetch(`${API}/api/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, password }),
    cache: 'no-store',
    signal: AbortSignal.timeout(TIMEOUT_MS),
  })
  if (res.status === 401 || res.status === 400) return null
  if (!res.ok) throw new Error(`Kloudspot ${res.status}`)
  return (await res.json()).token
}

/**
 * Authenticated call: POST when there's a body, else GET.
 * 401 means the JWT expired, so go to /session-expired (which clears the cookie).
 * redirect() works by throwing, so callers that catch errors must rethrow it (unstable_rethrow).
 */
export async function kfetch<T>(path: string, body?: unknown): Promise<T> {
  const token = await getToken()
  if (!token) redirect('/session-expired')
  const res = await fetch(`${API}${path}`, {
    method: body === undefined ? 'GET' : 'POST',
    headers: {
      Authorization: `Bearer ${token}`,
      ...(body === undefined ? {} : { 'Content-Type': 'application/json' }),
    },
    body: body === undefined ? undefined : JSON.stringify(body),
    cache: 'no-store',
    signal: AbortSignal.timeout(TIMEOUT_MS),
  })
  if (res.status === 401) redirect('/session-expired')
  if (!res.ok) throw new Error(`Kloudspot ${res.status}`)
  return res.json()
}
