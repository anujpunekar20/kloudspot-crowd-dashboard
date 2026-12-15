'use client'

import { useRef, useState } from 'react'
import type { Site } from '@/lib/kloudspot'
import { timeIn } from '@/lib/time'
import { liveCardState } from '@/realtime/card-state'
import type { Alert } from '@/realtime/events'
import { useRealtime } from '@/realtime/RealtimeProvider'
import { BellIcon, CloseIcon } from './Icons'
import { MetricCard, MetricSkeleton } from './MetricCard'

// ---------- Live Occupancy card: always "now", whatever date is selected ----------

export function LiveOccupancyCard({ siteId }: { siteId: string }) {
  const { status, occupancy } = useRealtime()
  const value = occupancy[siteId] ?? null
  const state = liveCardState(status, value)

  if (state === 'loading') return <MetricSkeleton />
  return (
    <MetricCard
      label={
        <span className="inline-flex items-center gap-2">
          Live occupancy
          {state === 'live' && <LiveDot />}
        </span>
      }
      value={value === null ? '—' : value.toLocaleString()}
      muted={state !== 'live'}
      footer={
        state === 'waiting' ? 'Connected · waiting for live data'
        : state === 'stale' ? 'Connection lost · reconnecting…'
        : 'People inside right now'
      }
    />
  )
}

function LiveDot() {
  return (
    <span className="relative flex size-2" aria-hidden>
      <span className="absolute inline-flex size-full animate-ping rounded-full bg-accent opacity-60" />
      <span className="relative inline-flex size-2 rounded-full bg-accent" />
    </span>
  )
}

// ---------- Connection status in the header ----------

export function ConnectionStatus() {
  const { status } = useRealtime()
  const [label, dot] =
    status === 'connected' ? ['Connected', 'bg-accent']
    : status === 'connecting' ? ['Connecting…', 'bg-ink-3']
    : ['Offline', 'bg-danger']
  return (
    <p aria-live="polite" className="flex h-9 items-center gap-2 text-sm text-ink-2">
      <span className={`size-2 rounded-full ${dot}`} aria-hidden />
      <span><span className="sr-only">Live updates: </span>{label}</span>
    </p>
  )
}

// ---------- Bell + alerts drawer ----------

const SEVERITY: Record<Alert['severity'], string> = {
  high: 'bg-danger-soft text-danger',
  medium: 'bg-warn-soft text-warn',
  low: 'bg-paper text-ink-2 ring-1 ring-rule-strong',
}

/** Alerts for the site selected in the header; the socket delivers every site's. */
export function AlertsDrawer({ site }: { site: Site }) {
  const realtime = useRealtime()
  const alerts = realtime.alerts[site.siteId] ?? []
  const unread = realtime.unread[site.siteId] ?? 0
  const markRead = () => realtime.markRead(site.siteId)
  const dialog = useRef<HTMLDialogElement>(null)
  const [filter, setFilter] = useState<Alert['severity'] | 'all'>('all')
  const shown = filter === 'all' ? alerts : alerts.filter((a) => a.severity === filter)
  const count = (f: typeof filter) => (f === 'all' ? alerts.length : alerts.filter((a) => a.severity === f).length)

  const open = () => {
    dialog.current?.showModal() // native modal: Esc closes, focus moves in, the page behind goes inert
    markRead()
  }

  return (
    <>
      <button
        type="button"
        onClick={open}
        aria-label={unread ? `Alerts, ${unread} unread` : 'Alerts'}
        className="relative grid size-9 place-items-center rounded-md border border-rule-strong bg-surface text-ink transition-colors hover:border-ink-3"
      >
        <BellIcon />
        {unread > 0 && (
          <span className="absolute -top-1.5 -right-1.5 grid h-5 min-w-5 place-items-center rounded-full bg-danger px-1 text-[11px] font-semibold text-white">
            {unread > 9 ? '9+' : unread}
          </span>
        )}
      </button>

      <dialog
        ref={dialog}
        aria-labelledby="alerts-title"
        aria-describedby="alerts-scope"
        onClose={markRead} // alerts that arrived while it was open have been seen
        onClick={(e) => e.target === dialog.current && dialog.current.close()} // click on the backdrop
        className="drawer m-0 ml-auto h-dvh max-h-dvh w-full max-w-md bg-surface p-0 text-ink shadow-[-12px_0_32px_-12px_rgb(15_31_30/0.25)] backdrop:bg-ink/30"
      >
        <div className="flex h-full flex-col">
          <div className="flex items-start justify-between gap-4 border-b border-rule px-6 py-4">
            <div>
              <h2 id="alerts-title" className="text-lg font-semibold tracking-tight">Alerts</h2>
              <p id="alerts-scope" className="mt-0.5 text-sm text-ink-2">
                Showing {site.name} only. Switch site to see others.
              </p>
            </div>
            <button
              type="button"
              onClick={() => dialog.current?.close()}
              aria-label="Close alerts"
              className="grid size-9 shrink-0 place-items-center rounded-md text-ink-2 hover:bg-paper hover:text-ink"
            >
              <CloseIcon />
            </button>
          </div>

          {alerts.length > 0 && (
            <div role="group" aria-label="Filter by severity" className="flex gap-1.5 border-b border-rule px-6 py-3">
              {(['all', 'high', 'medium', 'low'] as const).map((f) => (
                <button
                  key={f}
                  type="button"
                  aria-pressed={filter === f}
                  onClick={() => setFilter(f)}
                  className={`h-8 rounded-md px-2.5 text-sm capitalize transition-colors ${
                    filter === f ? 'bg-ink font-semibold text-paper' : 'text-ink-2 hover:bg-paper hover:text-ink'
                  }`}
                >
                  {f} <span className={filter === f ? 'text-paper/70' : 'text-ink-3'}>{count(f)}</span>
                </button>
              ))}
            </div>
          )}

          {alerts.length === 0 ? (
            <div className="flex flex-1 flex-col items-center justify-center gap-1 px-6 text-center">
              <p className="font-medium">{realtime.status === 'connected' ? 'No alerts yet' : 'Connecting to live alerts…'}</p>
              <p className="text-sm text-ink-2">Entries and exits flagged by zone appear here as they happen.</p>
            </div>
          ) : (
            <ol className="flex-1 divide-y divide-rule overflow-y-auto">
              {shown.map((a) => (
                <li key={a.id} className="flex items-start gap-4 px-6 py-4">
                  <time className="w-12 shrink-0 pt-0.5 text-sm text-ink-2" dateTime={new Date(a.at).toISOString()}>
                    {timeIn(a.at, site.timezone)}
                  </time>
                  <div className="min-w-0 flex-1">
                    <p className="font-medium">
                      {a.personName} {a.action === 'entry' ? 'entered' : 'exited'}
                    </p>
                    <p className="truncate text-sm text-ink-2">{a.zoneName}</p>
                  </div>
                  <span className={`rounded-sm px-2 py-0.5 text-xs font-semibold capitalize ${SEVERITY[a.severity]}`}>
                    {a.severity}
                  </span>
                </li>
              ))}
            </ol>
          )}
        </div>
      </dialog>
    </>
  )
}
