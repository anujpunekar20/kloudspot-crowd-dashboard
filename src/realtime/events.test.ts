import { describe, expect, it } from 'vitest'
import { applyOccupancy, pushAlert, siteTotal, toAlert, toOccupancy, type Alert } from './events'

describe('toAlert', () => {
  it('drops payloads it cannot read', () => {
    expect(toAlert(null)).toBeNull()
    expect(toAlert('hello')).toBeNull()
    expect(toAlert({ foo: 1 })).toBeNull()
    expect(toAlert({ siteId: 's', personName: 'Ahmad', action: 'dance', zoneName: 'Z', severity: 'high', ts: 1 })).toBeNull()
  })
  it('reads the expected shape', () => {
    expect(toAlert({ siteId: 's', personName: 'Ahmad', action: 'entry', zoneName: 'Zone A', severity: 'high', ts: 1 }))
      .toMatchObject({ siteId: 's', personName: 'Ahmad', action: 'entry', zoneName: 'Zone A', severity: 'high', at: 1 })
  })
  it('accepts likely near-miss field names', () => {
    expect(toAlert({ siteId: 's', name: 'Lin', action: 'EXITED', zone: 'Gate', securityLevel: 'LOW', timestamp: 5 }))
      .toMatchObject({ personName: 'Lin', action: 'exit', zoneName: 'Gate', severity: 'low', at: 5 })
  })
  it('accepts an ISO timestamp', () => {
    expect(toAlert({ siteId: 's', personName: 'A', action: 'entry', zoneName: 'Z', severity: 'medium', timestamp: '2026-10-20T10:00:00Z' })?.at)
      .toBe(Date.UTC(2026, 9, 20, 10))
  })
})

describe('toOccupancy', () => {
  it('rejects a non-numeric count', () => {
    expect(toOccupancy({ siteId: 's', zoneId: 'z', count: 'x' })).toBeNull()
    expect(toOccupancy(undefined)).toBeNull()
  })
  it('reads count or occupancy', () => {
    expect(toOccupancy({ siteId: 's', zoneId: 'z', count: 3 })).toEqual({ siteId: 's', zoneId: 'z', count: 3 })
    expect(toOccupancy({ siteId: 's', zoneId: 'z', occupancy: 7 })).toEqual({ siteId: 's', zoneId: 'z', count: 7 })
  })
  it('treats a site-level update without a zone as one "site" zone', () => {
    expect(toOccupancy({ siteId: 's', occupancy: 40 })).toEqual({ siteId: 's', zoneId: 'site', count: 40 })
  })
})

describe('occupancy state', () => {
  it('sums the latest count of each zone; a new count replaces, never adds', () => {
    let s = applyOccupancy({}, { siteId: 's', zoneId: 'z1', count: 3 })
    s = applyOccupancy(s, { siteId: 's', zoneId: 'z2', count: 4 })
    s = applyOccupancy(s, { siteId: 's', zoneId: 'z1', count: 5 })
    expect(siteTotal(s, 's')).toBe(9)
  })
  it('is null for a site with no updates yet', () => {
    expect(siteTotal({}, 'other')).toBeNull()
  })
  it('does not mutate the previous state', () => {
    const s0 = {}
    applyOccupancy(s0, { siteId: 's', zoneId: 'z', count: 1 })
    expect(s0).toEqual({})
  })
})

describe('pushAlert', () => {
  const a = (id: string): Alert => ({ id, siteId: 's', personName: 'P', action: 'entry', zoneName: 'Z', severity: 'low', at: 1 })
  it('puts the newest first', () => {
    expect(pushAlert([a('1')], a('2'))[0].id).toBe('2')
  })
  it('keeps at most 50', () => {
    const fifty = Array.from({ length: 50 }, (_, i) => a(String(i)))
    const next = pushAlert(fifty, a('new'))
    expect(next).toHaveLength(50)
    expect(next[0].id).toBe('new')
  })
})
