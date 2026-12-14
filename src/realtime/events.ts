// Socket.IO payloads, turned into data the UI trusts.
//
// Kloudspot hasn't documented its event names or payload shapes, and the simulator is stopped, so
// these are assumptions. The normalizers accept a few likely field names and return null for
// anything they can't read: an unexpected payload is ignored, it never crashes the UI.

export const ALERT_EVENT = 'alert'
export const OCCUPANCY_EVENT = 'live_occupancy'

export type Severity = 'high' | 'medium' | 'low'
export type Alert = {
  id: string
  siteId: string
  personName: string
  action: 'entry' | 'exit'
  zoneName: string
  severity: Severity
  at: number // epoch ms
}
export type OccupancyUpdate = { siteId: string; zoneId: string; count: number }
/** siteId -> zoneId -> latest count */
export type OccupancyState = Record<string, Record<string, number>>

type Obj = Record<string, unknown>
const isObj = (v: unknown): v is Obj => typeof v === 'object' && v !== null
const str = (o: Obj, ...keys: string[]) => {
  for (const k of keys) if (typeof o[k] === 'string' && o[k]) return o[k] as string
}
const num = (o: Obj, ...keys: string[]) => {
  for (const k of keys) if (typeof o[k] === 'number' && Number.isFinite(o[k])) return o[k] as number
}

function toAction(v: string | undefined): Alert['action'] | null {
  const s = v?.toLowerCase() ?? ''
  if (s.startsWith('ent')) return 'entry' // entry, enter, entered
  if (s.startsWith('exi')) return 'exit' // exit, exited
  return null
}

function toTime(o: Obj): number {
  const n = num(o, 'ts', 'timestamp', 'at', 'time', 'utc')
  if (n !== undefined) return n
  const s = str(o, 'ts', 'timestamp', 'at', 'time')
  const parsed = s ? Date.parse(s) : NaN
  return Number.isNaN(parsed) ? Date.now() : parsed
}

export function toAlert(p: unknown): Alert | null {
  if (!isObj(p)) return null
  const siteId = str(p, 'siteId', 'site_id')
  const personName = str(p, 'personName', 'name', 'person')
  const action = toAction(str(p, 'action', 'type', 'event'))
  const zoneName = str(p, 'zoneName', 'zone')
  const severity = str(p, 'severity', 'securityLevel', 'level')?.toLowerCase()
  if (!siteId || !personName || !action || !zoneName) return null
  if (severity !== 'high' && severity !== 'medium' && severity !== 'low') return null
  const at = toTime(p)
  return { id: str(p, 'id', 'alertId') ?? `${siteId}-${at}-${personName}`, siteId, personName, action, zoneName, severity, at }
}

export function toOccupancy(p: unknown): OccupancyUpdate | null {
  if (!isObj(p)) return null
  const siteId = str(p, 'siteId', 'site_id')
  const count = num(p, 'count', 'occupancy', 'value', 'liveOccupancy')
  if (!siteId || count === undefined) return null
  return { siteId, zoneId: str(p, 'zoneId', 'zone_id', 'floorId') ?? 'site', count }
}

/** Each zone keeps its latest count; a new count for the same zone replaces the old one. */
export function applyOccupancy(s: OccupancyState, u: OccupancyUpdate): OccupancyState {
  return { ...s, [u.siteId]: { ...s[u.siteId], [u.zoneId]: u.count } }
}

/** People inside the site now: the sum over its zones. null until the first update arrives. */
export function siteTotal(s: OccupancyState, siteId: string): number | null {
  const zones = s[siteId]
  return zones ? Object.values(zones).reduce((a, b) => a + b, 0) : null
}

/** Newest first, capped so a long shift can't grow the list without limit. */
export function pushAlert(list: Alert[], a: Alert, cap = 50): Alert[] {
  return [a, ...list].slice(0, cap)
}
