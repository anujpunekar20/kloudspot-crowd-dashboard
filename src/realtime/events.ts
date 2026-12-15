// Socket.IO payloads, turned into data the UI trusts.
//
// Kloudspot doesn't document its events. These shapes were captured from staging on 2026-12-15
// (real samples in events.test.ts). The normalizers return null for anything else: an unexpected
// payload is ignored, it never crashes the UI.
//
// Staging also emits `sim:event`, which repeats every alert under the same eventId. Don't
// subscribe to it as well, or each alert shows twice.

import type { Severity } from '@/lib/kloudspot'

export const ALERT_EVENT = 'alert'
export const OCCUPANCY_EVENT = 'live_occupancy'

export type Alert = {
  id: string
  siteId: string
  personName: string
  action: 'entry' | 'exit'
  zoneName: string
  severity: Severity
  at: number // epoch ms
}
export type OccupancyUpdate = { siteId: string; count: number }
/** siteId -> people inside now */
export type OccupancyState = Record<string, number>

type Obj = Record<string, unknown>
const isObj = (v: unknown): v is Obj => typeof v === 'object' && v !== null
const isText = (v: unknown): v is string => typeof v === 'string' && v !== ''

// entry/exit: the person came into or left the site. zone-*: they moved between its zones.
const ACTIONS = new Map<unknown, Alert['action']>([
  ['entry', 'entry'], ['zone-entry', 'entry'],
  ['exit', 'exit'], ['zone-exit', 'exit'],
])

export function toAlert(p: unknown): Alert | null {
  if (!isObj(p)) return null
  const { eventId, siteId, personName, zoneName, severity, ts } = p
  const action = ACTIONS.get(p.direction)
  if (!action || !isText(eventId) || !isText(siteId) || !isText(personName) || !isText(zoneName)) return null
  if (severity !== 'high' && severity !== 'medium' && severity !== 'low') return null
  if (!Number.isFinite(ts)) return null
  return { id: eventId, siteId, personName, action, zoneName, severity, at: ts as number }
}

/** `siteOccupancy` is already the whole site's total, so zones are never added up here. */
export function toOccupancy(p: unknown): OccupancyUpdate | null {
  if (!isObj(p) || !isText(p.siteId) || !Number.isFinite(p.siteOccupancy)) return null
  return { siteId: p.siteId, count: p.siteOccupancy as number }
}

/** Newest first, capped so a long shift can't grow the list without limit. */
export function pushAlert(list: Alert[], a: Alert, cap = 50): Alert[] {
  return [a, ...list].slice(0, cap)
}
