import 'server-only'
import { cache } from 'react'
import { redirect } from 'next/navigation'
import type { DayRange } from './time'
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
  entryUtc: number
  entryLocal: string
  exitUtc: number | null // null while the person is still inside
  exitLocal: string | null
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

export async function getFootfall(siteId: string, r: DayRange): Promise<number> {
  return (await kfetch<{ footfall: number }>('/api/analytics/footfall', range(siteId, r))).footfall
}

export async function getDwell(siteId: string, r: DayRange): Promise<number> {
  return (await kfetch<{ avgDwellMinutes: number }>('/api/analytics/dwell', range(siteId, r))).avgDwellMinutes
}

export async function getOccupancy(siteId: string, r: DayRange): Promise<OccupancyBucket[]> {
  return (await kfetch<{ buckets: OccupancyBucket[] }>('/api/analytics/occupancy', range(siteId, r))).buckets
}

export async function getDemographics(siteId: string, r: DayRange): Promise<DemographicsBucket[]> {
  return (await kfetch<{ buckets: DemographicsBucket[] }>('/api/analytics/demographics', range(siteId, r))).buckets
}

export function getEntries(siteId: string, r: DayRange, page: number, pageSize = 10): Promise<EntriesPage> {
  return kfetch<EntriesPage>('/api/analytics/entry-exit', { ...range(siteId, r), pageNumber: page, pageSize })
}
