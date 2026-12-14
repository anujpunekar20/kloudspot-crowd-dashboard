import { describe, expect, it } from 'vitest'
import { liveCardState } from './card-state'

describe('liveCardState', () => {
  it('maps the four main states', () => {
    expect(liveCardState('connecting', null)).toBe('loading')
    expect(liveCardState('connected', null)).toBe('waiting')
    expect(liveCardState('connected', 5)).toBe('live')
    expect(liveCardState('disconnected', 5)).toBe('stale')
  })
  it('shows "reconnecting" when the connection dropped before any data arrived', () => {
    expect(liveCardState('disconnected', null)).toBe('stale')
  })
  it('never calls an old value live while reconnecting', () => {
    expect(liveCardState('connecting', 5)).toBe('stale')
  })
  it('treats zero as a real live value', () => {
    expect(liveCardState('connected', 0)).toBe('live')
  })
})
