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

/** "30/10/2026 19:36:04" -> "19:36". The API already localized it to the site's timezone. */
export function timeOf(local: string | null): string {
  return local ? local.slice(11, 16) : '--'
}
