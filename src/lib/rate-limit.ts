// Slows down password guessing. Fixed window, counted per client IP.
// ponytail: in memory, so each server instance counts separately and a redeploy resets it.
// Move to a Vercel Firewall rule or Redis if this ever guards real accounts.
export const MAX_FAILURES = 10
export const WINDOW_MS = 15 * 60_000
const MAX_KEYS = 10_000

const windows = new Map<string, { used: number; resetAt: number }>()

/**
 * Reserves an attempt; false means blocked. Call it BEFORE checking the password, so many requests
 * sent at once can't all get past the count. Give the attempt back with refundAttempt if it wasn't a wrong password.
 */
export function takeAttempt(key: string, now: number = Date.now()): boolean {
  let w = windows.get(key)
  if (!w || w.resetAt <= now) {
    windows.delete(key) // re-inserting keeps the Map ordered by age
    if (windows.size >= MAX_KEYS) windows.delete(windows.keys().next().value!) // oldest first
    w = { used: 0, resetAt: now + WINDOW_MS }
    windows.set(key, w)
  }
  if (w.used >= MAX_FAILURES) return false
  w.used++
  return true
}

export function refundAttempt(key: string): void {
  const w = windows.get(key)
  if (w && w.used > 0) w.used--
}
