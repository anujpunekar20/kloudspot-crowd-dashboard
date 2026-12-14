import type { Site } from './kloudspot'
import { isValidDate, todayIn } from './time'

// The URL is the source of truth for what the user is looking at:
// reloads, back/forward and shared links all reproduce the same view.
export type View = { site: Site; date: string; page: number }

type Params = Record<string, string | string[] | undefined>
const first = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v)

/** Never throws: anything hand-edited or stale falls back to a default. */
export function parseView(params: Params, sites: Site[], now: number = Date.now()): View {
  const site = sites.find((s) => s.siteId === first(params.site)) ?? sites[0]
  const rawDate = first(params.date)
  const date = rawDate && isValidDate(rawDate) ? rawDate : todayIn(site.timezone, now)
  const rawPage = first(params.page) ?? ''
  const page = /^\d+$/.test(rawPage) && Number(rawPage) >= 1 ? Number(rawPage) : 1
  return { site, date, page }
}

export function viewHref(path: string, v: { siteId: string; date: string; page?: number }): string {
  const q = new URLSearchParams({ site: v.siteId, date: v.date })
  if (v.page) q.set('page', String(v.page))
  return `${path}?${q}`
}
