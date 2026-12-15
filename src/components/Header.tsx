'use client'

import { useEffect, useOptimistic, useState, useTransition } from 'react'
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

  // The URL only changes once the server answers. Until then the pickers show the new choice, and
  // `data-pending` dims the old data (see the (app) layout), so a slow API never looks like a dead click.
  const [pending, startTransition] = useTransition()
  const [picked, setPicked] = useOptimistic({ siteId: site.siteId, date })

  // Changing site or date starts over at page 1 (old page numbers mean nothing in a new view).
  const go = (next: { siteId: string; date: string }) =>
    startTransition(() => {
      setPicked(next)
      router.push(viewHref(pathname, next))
    })

  return (
    <header data-pending={pending || undefined} className="flex flex-wrap items-end gap-x-6 gap-y-4 border-b border-rule pb-5">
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
            value={picked.siteId}
            onChange={(e) => go({ ...picked, siteId: e.target.value })}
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
            value={picked.date}
            onChange={(e) => e.target.value && go({ ...picked, date: e.target.value })}
            className="field h-9 w-auto"
          />
        </label>
        <span role="status" className="sr-only">{pending ? 'Loading the new view' : ''}</span>
        <ConnectionStatus />
        <AlertsDrawer site={site} />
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
