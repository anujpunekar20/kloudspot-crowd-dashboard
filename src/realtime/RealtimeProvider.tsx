'use client'

import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react'
import { io } from 'socket.io-client'
import {
  ALERT_EVENT, OCCUPANCY_EVENT, pushAlert, toAlert, toOccupancy,
  type Alert, type OccupancyState,
} from './events'

export type SocketStatus = 'connecting' | 'connected' | 'disconnected'

type Realtime = {
  status: SocketStatus
  occupancy: OccupancyState
  /** Keyed by siteId: the socket delivers every site's alerts, the UI shows the selected site's. */
  alerts: Record<string, Alert[]>
  unread: Record<string, number>
  markRead(siteId: string): void
}

const RealtimeContext = createContext<Realtime | null>(null)

export function useRealtime(): Realtime {
  const ctx = useContext(RealtimeContext)
  if (!ctx) throw new Error('useRealtime must be used inside <RealtimeProvider>')
  return ctx
}

const RETRY_MS = 5_000

/** The JWT, or null when our server says we're signed out. Throws on anything else (network, 5xx). */
async function fetchToken(): Promise<string | null> {
  const res = await fetch('/api/socket-token', { cache: 'no-store' })
  if (res.status === 401) return null
  if (!res.ok) throw new Error(`socket-token ${res.status}`)
  return (await res.json()).token
}

/**
 * One socket for the whole signed-in app. It lives in the (app) layout, so it stays connected
 * (and keeps its alerts) while you move between Overview and Crowd Entries.
 */
export function RealtimeProvider({ children }: { children: ReactNode }) {
  const [status, setStatus] = useState<SocketStatus>('connecting')
  const [occupancy, setOccupancy] = useState<OccupancyState>({})
  const [alerts, setAlerts] = useState<Record<string, Alert[]>>({})
  const [unread, setUnread] = useState<Record<string, number>>({})

  useEffect(() => {
    let socket: ReturnType<typeof io> | null = null
    let cancelled = false
    let retriedAuth = false
    let retryTimer: ReturnType<typeof setTimeout> | undefined

    // A full navigation on purpose: /session-expired is a route handler that clears the cookie.
    // eslint-disable-next-line @next/next/no-location-assign-relative-destination
    const toLogin = () => window.location.assign('/session-expired')

    const retryLater = () => {
      clearTimeout(retryTimer)
      retryTimer = setTimeout(connect, RETRY_MS)
    }

    // First connection, and every reconnection that needs a fresh token.
    async function connect() {
      // The token lives only in this closure: not in state, storage, a cookie JS can read, or a URL.
      let token: string | null
      try {
        token = await fetchToken()
      } catch {
        if (cancelled) return
        setStatus('disconnected')
        return retryLater() // our server hiccuped; that's no reason to sign anyone out
      }
      if (cancelled) return
      if (!token) return toLogin()

      if (socket) {
        socket.auth = { token }
        socket.connect()
        return
      }
      socket = io(process.env.NEXT_PUBLIC_SOCKET_URL, { auth: { token }, transports: ['websocket', 'polling'] })
      socket.on('connect', () => {
        setStatus('connected')
        retriedAuth = false // a long shift outlives several tokens; each expiry gets its own retry
      })
      socket.on('disconnect', (reason) => {
        setStatus('disconnected')
        // Socket.IO reconnects by itself after a network drop, but not when the server hangs up.
        if (reason === 'io server disconnect') retryLater()
      })
      socket.on('connect_error', (err) => {
        setStatus('disconnected')
        // Kloudspot rejects a missing/expired JWT with "Authentication error". The JWT lasts an
        // hour, so fetch a fresh one once; if the server says we're signed out, go to login.
        if (/auth/i.test(err.message) && !retriedAuth) {
          retriedAuth = true
          connect()
        }
      })
      if (process.env.NODE_ENV === 'development') {
        // Events are undocumented: log everything, so a changed name or shape shows up in the console.
        socket.onAny((event, ...args) => console.debug('[socket]', event, args))
      }
      socket.on(OCCUPANCY_EVENT, (payload: unknown) => {
        const u = toOccupancy(payload)
        if (u) setOccupancy((s) => ({ ...s, [u.siteId]: u.count }))
      })
      socket.on(ALERT_EVENT, (payload: unknown) => {
        const a = toAlert(payload)
        if (!a) return
        setAlerts((s) => ({ ...s, [a.siteId]: pushAlert(s[a.siteId] ?? [], a) }))
        setUnread((s) => ({ ...s, [a.siteId]: Math.min((s[a.siteId] ?? 0) + 1, 50) }))
      })
    }

    connect()
    return () => {
      cancelled = true
      clearTimeout(retryTimer)
      socket?.disconnect()
    }
  }, [])

  const markRead = useCallback((siteId: string) => setUnread((s) => ({ ...s, [siteId]: 0 })), [])

  return (
    <RealtimeContext.Provider value={{ status, occupancy, alerts, unread, markRead }}>
      {children}
    </RealtimeContext.Provider>
  )
}
