'use client'

import { useRef, useState } from 'react'
import type { Site } from '@/lib/kloudspot'
import { liveCardState } from '@/realtime/card-state'
import { siteTotal, type Alert } from '@/realtime/events'
import { useRealtime } from '@/realtime/RealtimeProvider'
import { BellIcon, CloseIcon } from './Icons'
import { MetricCard, MetricSkeleton } from './MetricCard'

// ---------- Live Occupancy card: always "now", whatever date is selected ----------

export function LiveOccupancyCard({ siteId }: { siteId: string }) {
  const { status, occupancy } = useRealtime()
  const value = siteTotal(occupancy, siteId)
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

export function AlertsDrawer({ sites }: { sites: Site[] }) {
  const { alerts, unread, markRead } = useRealtime()
  const dialog = useRef<HTMLDialogElement>(null)
  const [filter, setFilter] = useState<Alert['severity'] | 'all'>('all')
  const shown = filter === 'all' ? alerts : alerts.filter((a) => a.severity === filter)
  const count = (f: typeof filter) => (f === 'all' ? alerts.length : alerts.filter((a) => a.severity === f).length)
  const siteOf = (id: string) => sites.find((s) => s.siteId === id)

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
        onClick={(e) => e.target === dialog.current && dialog.current.close()} // click on the backdrop
        className="drawer m-0 ml-auto h-dvh max-h-dvh w-full max-w-md bg-surface p-0 text-ink shadow-[-12px_0_32px_-12px_rgb(15_31_30/0.25)] backdrop:bg-ink/30"
      >
        <div className="flex h-full flex-col">
          <div className="flex items-center justify-between border-b border-rule px-6 py-4">
            <h2 id="alerts-title" className="text-lg font-semibold tracking-tight">Alerts</h2>
            <button
              type="button"
              onClick={() => dialog.current?.close()}
              aria-label="Close alerts"
              className="grid size-9 place-items-center rounded-md text-ink-2 hover:bg-paper hover:text-ink"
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
              <p className="font-medium">No alerts yet</p>
              <p className="text-sm text-ink-2">Entries and exits flagged by zone appear here as they happen.</p>
            </div>
          ) : (
            <ol className="flex-1 divide-y divide-rule overflow-y-auto">
              {shown.map((a) => (
                <li key={a.id} className="flex items-start gap-4 px-6 py-4">
                  <time className="w-12 shrink-0 pt-0.5 text-sm text-ink-2" dateTime={new Date(a.at).toISOString()}>
                    {/* the site's clock, like every other time on screen */}
                    {new Intl.DateTimeFormat('en-GB', { hour: '2-digit', minute: '2-digit', timeZone: siteOf(a.siteId)?.timezone }).format(a.at)}
                  </time>
                  <div className="min-w-0 flex-1">
                    <p className="font-medium">
                      {a.personName} {a.action === 'entry' ? 'entered' : 'exited'}
                    </p>
                    <p className="truncate text-sm text-ink-2">{a.zoneName} · {siteOf(a.siteId)?.name ?? 'Unknown site'}</p>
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
