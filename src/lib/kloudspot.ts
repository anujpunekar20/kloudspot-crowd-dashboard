import 'server-only'
import { cache } from 'react'
import { redirect } from 'next/navigation'
import type { DayRange } from './time'
import { getToken } from './session'

// Server-only client for Kloudspot's REST API (the BFF side). The browser never calls these URLs.
const API = process.env.KLOUDSPOT_API_URL

// Staging analytics calls take 4-40 s depending on load; give them room before showing an error.
const TIMEOUT_MS = 45_000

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
 * Kloudspot answers an expired or invalid JWT with 403 ("Invalid or expired token") and a
 * missing one with 401. Either way the session is over: go to /session-expired (clears the cookie).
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
  if (res.status === 401 || res.status === 403) redirect('/session-expired')
  if (!res.ok) throw new Error(`Kloudspot ${res.status}`)
  return res.json()
}

// ---------- Types (Swagger plus what the real responses contain) ----------

export type Severity = 'high' | 'medium' | 'low'
export type Zone = { zoneId: string; name: string; securityLevel: Severity }
export type Site = { siteId: string; name: string; city: string; country: string; timezone: string; zones: Zone[] }

/** `local` is already formatted in the site's timezone: "DD/MM/YYYY HH:MM:SS". */
export type OccupancyBucket = { utc: number; local: string; avg: number }
export type DemographicsBucket = { utc: number; local: string; male: number; female: number }

export type EntryRecord = {
  personId: string
  personName: string
  gender: 'male' | 'female' // undocumented in Swagger, present in every record
  zoneId: string
  zoneName: string
  severity: Severity
  // The API also sends entryLocal/exitLocal, but they hold UTC, not the site's time. Left out so nobody uses them.
  entryUtc: number
  exitUtc: number | null // null while the person is still inside
  dwellMinutes: number | null
}
export type EntriesPage = {
  totalRecords: number
  totalPages: number
  pageNumber: number
  pageSize: number
  records: EntryRecord[]
}

// ---------- Data functions: thin wrappers returning only what the UI needs ----------

/** cache(): the layout and the page both ask for sites; one request per render. */
export const getSites = cache(() => kfetch<Site[]>('/api/sites'))

const range = (siteId: string, r: DayRange) => ({ siteId, fromUtc: r.fromUtc, toUtc: r.toUtc })

// A finished day's analytics never change, so keep them in server memory. Today's are always fetched.
// Safe to share between users: the data is per site, not per user, and every request has already
// passed getSites() with its own token before a widget asks for analytics.
// ponytail: unbounded-ish Map per server instance (capped at 500); a shared cache (Redis/KV) if it ever matters.
const pastDays = new Map<string, Promise<unknown>>()
function analytics<T>(path: string, body: { toUtc: number }): Promise<T> {
  if (body.toUtc >= Date.now()) return kfetch<T>(path, body)
  const key = path + JSON.stringify(body)
  let hit = pastDays.get(key) as Promise<T> | undefined
  if (!hit) {
    if (pastDays.size >= 500) pastDays.delete(pastDays.keys().next().value!)
    hit = kfetch<T>(path, body)
    hit.catch(() => pastDays.delete(key)) // never cache a failure
    pastDays.set(key, hit)
  }
  return hit
}

export async function getFootfall(siteId: string, r: DayRange): Promise<number> {
  return (await analytics<{ footfall: number }>('/api/analytics/footfall', range(siteId, r))).footfall
}

export async function getDwell(siteId: string, r: DayRange): Promise<number> {
  return (await analytics<{ avgDwellMinutes: number }>('/api/analytics/dwell', range(siteId, r))).avgDwellMinutes
}

export async function getOccupancy(siteId: string, r: DayRange): Promise<OccupancyBucket[]> {
  return (await analytics<{ buckets: OccupancyBucket[] }>('/api/analytics/occupancy', range(siteId, r))).buckets
}

export async function getDemographics(siteId: string, r: DayRange): Promise<DemographicsBucket[]> {
  return (await analytics<{ buckets: DemographicsBucket[] }>('/api/analytics/demographics', range(siteId, r))).buckets
}

export function getEntries(siteId: string, r: DayRange, page: number, pageSize = 10): Promise<EntriesPage> {
  return kfetch<EntriesPage>('/api/analytics/entry-exit', { ...range(siteId, r), pageNumber: page, pageSize })
}
