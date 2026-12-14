import type { SocketStatus } from './RealtimeProvider'

/**
 * What the Live Occupancy card shows. Two separate questions decide it: is the socket connected,
 * and has a value arrived yet? Keeping them apart is what stops a spinner from spinning forever.
 *   loading  first connection in progress, nothing known yet  -> skeleton
 *   waiting  connected, but no event has arrived yet          -> "—", "Waiting for live data"
 *   live     connected with a value                           -> the value, pulsing dot
 *   stale    not connected (or reconnecting)                  -> last value greyed, "Reconnecting…"
 */
export type CardState = 'loading' | 'waiting' | 'live' | 'stale'

export function liveCardState(status: SocketStatus, value: number | null): CardState {
  if (status === 'connected') return value === null ? 'waiting' : 'live'
  if (status === 'connecting' && value === null) return 'loading'
  return 'stale'
}
