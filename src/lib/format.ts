const pad = (n: number) => String(n).padStart(2, '0')

/**
 * Rounded % change from `previous` to `current`.
 * null when previous is 0: there is no honest percentage, and the UI decides what to say.
 */
export function percentChange(current: number, previous: number): number | null {
  if (previous === 0) return null
  return Math.round(((current - previous) / previous) * 100)
}

/** 8.5 -> "08min 30sec" (the Avg Dwell card). */
export function formatDwell(minutes: number): string {
  const secs = Math.round(minutes * 60)
  return `${pad(Math.floor(secs / 60))}min ${pad(secs % 60)}sec`
}

/** 135 -> "02:15"; null (person still inside) -> "--" (the entries table). */
export function formatDuration(minutes: number | null): string {
  if (minutes == null) return '--'
  const m = Math.round(minutes)
  return `${pad(Math.floor(m / 60))}:${pad(m % 60)}`
}

/**
 * "30/10/2026 19:00:00" -> "19:00", for chart buckets, whose `local` really is the site's time.
 * Not for entry records: their `entryLocal` is UTC despite its name. Use timeIn(entryUtc, timeZone).
 */
export function timeOf(local: string): string {
  return local.slice(11, 16)
}

/** "2026-12-15" -> "15 Dec 2026". Formatted as UTC so the server's own timezone can't shift the day. */
export function formatDate(date: string): string {
  return new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' })
    .format(Date.parse(`${date}T00:00:00Z`))
}

/**
 * A chart value, or null for an hour that hasn't happened yet. The API sends 0 for those, which
 * would draw today's line crashing to an empty building right after the LIVE marker.
 */
export function soFar(hour: string, value: number, liveHour?: string): number | null {
  return liveHour && hour > liveHour ? null : Math.round(value)
}
