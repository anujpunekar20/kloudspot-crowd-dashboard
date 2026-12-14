'use client'

import { useEffect, useState } from 'react'
import { usePathname, useRouter, useSearchParams } from 'next/navigation'
import type { Site } from '@/lib/kloudspot'
import { parseView, viewHref } from '@/lib/view'
import { AlertsDrawer, ConnectionStatus } from './Live'

/**
 * Site name + its local clock, then the view controls. A client component: layouts don't
 * receive searchParams, and the controls react to input. Also holds live status and the alerts bell.
 */
export function Header({ sites }: { sites: Site[] }) {
  const params = useSearchParams()
  const pathname = usePathname()
  const router = useRouter()
  const { site, date } = parseView(Object.fromEntries(params), sites)

  // Changing site or date starts over at page 1 (old page numbers mean nothing in a new view).
  const go = (siteId: string, d: string) => router.push(viewHref(pathname, { siteId, date: d }))

  return (
    <header className="flex flex-wrap items-end gap-x-6 gap-y-4 border-b border-rule pb-5">
      <div className="mr-auto min-w-0">
        <h1 className="truncate text-2xl font-semibold tracking-tight sm:text-3xl">{site.name}</h1>
        <p className="mt-1 text-sm text-ink-2">
          {site.city}, {site.country} · <LocalClock timeZone={site.timezone} />
        </p>
      </div>

      <div className="flex flex-wrap items-end gap-3">
        <label className="flex flex-col gap-1 text-xs font-medium text-ink-2">
          Site
          <select
            value={site.siteId}
            onChange={(e) => go(e.target.value, date)}
            className="field h-9 w-auto min-w-44 pr-8"
          >
            {sites.map((s) => (
              <option key={s.siteId} value={s.siteId}>{s.name}</option>
            ))}
          </select>
        </label>
        <label className="flex flex-col gap-1 text-xs font-medium text-ink-2">
          Date
          <input
            type="date"
            value={date}
            onChange={(e) => e.target.value && go(site.siteId, e.target.value)}
            className="field h-9 w-auto"
          />
        </label>
        <ConnectionStatus />
        <AlertsDrawer sites={sites} />
      </div>
    </header>
  )
}

/** "14:32 local", ticking. Rendered after mount so server and client HTML agree. */
function LocalClock({ timeZone }: { timeZone: string }) {
  const [now, setNow] = useState<number | null>(null)
  useEffect(() => {
    const tick = () => setNow(Date.now())
    tick()
    const id = setInterval(tick, 15_000)
    return () => clearInterval(id)
  }, [])
  if (now === null) return <span className="inline-block w-20" />
  const time = new Intl.DateTimeFormat('en-GB', { timeZone, hour: '2-digit', minute: '2-digit' }).format(now)
  return <time className="font-medium text-ink">{time} local time</time>
}
