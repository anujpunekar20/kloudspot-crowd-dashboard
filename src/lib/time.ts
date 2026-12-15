// "Day" always means the site's calendar day in its IANA timezone.
// The API takes epoch-ms ranges with an inclusive end (next midnight - 1 ms).

export type DayRange = { fromUtc: number; toUtc: number }

const DAY_MS = 86_400_000

/** The calendar date (YYYY-MM-DD) it currently is in `timeZone`. */
export function todayIn(timeZone: string, now: number = Date.now()): string {
  // en-CA formats dates as YYYY-MM-DD.
  return new Intl.DateTimeFormat('en-CA', { timeZone }).format(now)
}

/** An instant on the site's clock: "14:37". null (person still inside) -> "--". */
export function timeIn(utc: number | null, timeZone: string): string {
  if (utc === null) return '--'
  return new Intl.DateTimeFormat('en-GB', { hour: '2-digit', minute: '2-digit', hourCycle: 'h23', timeZone }).format(utc)
}

/** The current hour on the site's clock as "HH:00": the charts' LIVE marker. */
export function hourIn(timeZone: string, now: number = Date.now()): string {
  return `${timeIn(now, timeZone).slice(0, 2)}:00`
}

/** The day before a YYYY-MM-DD date. Pure calendar math in UTC, so no DST surprises. */
export function previousDay(date: string): string {
  return new Date(Date.parse(`${date}T00:00:00Z`) - DAY_MS).toISOString().slice(0, 10)
}

/** True only for real calendar dates in YYYY-MM-DD form. */
export function isValidDate(s: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(s)) return false
  const t = Date.parse(`${s}T00:00:00Z`)
  // Round-trip check rejects dates like 2026-02-30 that Date.parse would roll over.
  return !Number.isNaN(t) && new Date(t).toISOString().slice(0, 10) === s
}

/**
 * The UTC range covering `date` as a calendar day in `timeZone`.
 * fromUtc = that day's midnight in the site's timezone.
 * toUtc   = the NEXT day's midnight there, minus 1 ms (inclusive end).
 *
 * Careful: a day is not always 24h. On DST change days it is 23 or 25 hours,
 * so compute both midnights separately instead of doing `from + 24h`.
 */
export function siteDayRange(date: string, timeZone: string): DayRange {
  const fmt = new Intl.DateTimeFormat('en-US', { timeZone, timeZoneName: 'longOffset' })

  // How far ahead of UTC the zone is at `instant`, in ms. "GMT+05:30" -> 19_800_000, "GMT" -> 0.
  const offsetMs = (instant: number): number => {
    const name = fmt.formatToParts(instant).find((p) => p.type === 'timeZoneName')!.value
    const m = name.match(/([+-])(\d{2}):(\d{2})/)
    if (!m) return 0
    const sign = m[1] === '+' ? 1 : -1
    return sign * (Number(m[2]) * 3_600_000 + Number(m[3]) * 60_000)
  }

  // Local midnight of `d` as a UTC instant. Guess with the offset at UTC midnight, then
  // re-measure the offset at the guess: on a DST change day the two can differ by an hour.
  const midnight = (d: string): number => {
    const guess = Date.parse(`${d}T00:00:00Z`)
    const first = guess - offsetMs(guess)
    return guess - offsetMs(first)
  }

  const nextDay = new Date(Date.parse(`${date}T00:00:00Z`) + DAY_MS).toISOString().slice(0, 10)
  return { fromUtc: midnight(date), toUtc: midnight(nextDay) - 1 }
}
