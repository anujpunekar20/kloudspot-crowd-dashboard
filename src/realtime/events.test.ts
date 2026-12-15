import { describe, expect, it } from 'vitest'
import { pushAlert, toAlert, toOccupancy, type Alert } from './events'

// Real payloads, captured from staging on 2026-12-15 while the simulator was running.
const ENTRY = {
  ts: 1797329316613, eventId: '9de93da7-0acd-4abb-bd03-cf2dda85560c', direction: 'entry', personName: 'Steve Haley',
  severity: 'high', zoneName: 'Dubai Mall HIGH Zone', zoneId: '788ab32d-bc8f-4071-9dbc-0bf44ecdb6b1',
  siteName: 'Dubai Mall', siteId: '8bd0d580-fdac-44a4-a6e4-367253099c4e', personId: '0e0eb77d-15a1-4734-9b4b-ed90dbd50ac7',
}
const ZONE_EXIT = {
  ts: 1797329314614, eventId: '94d8ad9a-9b41-442a-b9d2-d41c6fc5e4c3', direction: 'zone-exit', personName: 'Claudia Kulas DVM',
  severity: 'medium', zoneName: 'San Francisco International Airport MEDIUM Zone', zoneId: '935e619c-516f-43b8-9657-4f00db8e2f90',
  siteName: 'San Francisco International Airport', siteId: 'd72e36d3-ca6c-4051-8b16-170d220d8df9',
}
const OCCUPANCY = {
  ts: 1797329315616, siteId: 'b0fa4e2a-2159-42e7-b97b-2a9d481158f6', siteOccupancy: 118,
  zoneId: '7228fb65-5a15-4e99-bc00-892affe2c204', zoneOccupancy: 32, genderCount: { male: 52, female: 66 },
}

describe('toAlert', () => {
  it('reads a real entry', () => {
    expect(toAlert(ENTRY)).toEqual({
      id: ENTRY.eventId, siteId: ENTRY.siteId, personName: 'Steve Haley', action: 'entry',
      zoneName: 'Dubai Mall HIGH Zone', severity: 'high', at: ENTRY.ts,
    })
  })
  it('reads all four directions', () => {
    const action = (direction: string) => toAlert({ ...ENTRY, direction })?.action
    expect(['entry', 'exit', 'zone-entry', 'zone-exit'].map(action)).toEqual(['entry', 'exit', 'entry', 'exit'])
  })
  it('reads a zone move, which has no personId', () => {
    expect(toAlert(ZONE_EXIT)).toMatchObject({ id: ZONE_EXIT.eventId, action: 'exit', severity: 'medium' })
  })
  it('drops payloads it cannot read', () => {
    expect(toAlert(null)).toBeNull()
    expect(toAlert('hello')).toBeNull()
    expect(toAlert({ foo: 1 })).toBeNull()
    expect(toAlert({ ...ENTRY, direction: 'dance' })).toBeNull()
    expect(toAlert({ ...ENTRY, severity: 'critical' })).toBeNull()
    expect(toAlert({ ...ENTRY, ts: 'soon' })).toBeNull()
    expect(toAlert({ ...ENTRY, eventId: undefined })).toBeNull()
  })
})

describe('toOccupancy', () => {
  it('takes the site total, not the zone count', () => {
    expect(toOccupancy(OCCUPANCY)).toEqual({ siteId: OCCUPANCY.siteId, count: 118 })
  })
  it('keeps zero: an empty site is a real reading', () => {
    expect(toOccupancy({ ...OCCUPANCY, siteOccupancy: 0 })?.count).toBe(0)
  })
  it('drops payloads it cannot read', () => {
    expect(toOccupancy(undefined)).toBeNull()
    expect(toOccupancy({ ...OCCUPANCY, siteOccupancy: 'x' })).toBeNull()
    expect(toOccupancy({ siteId: 's', zoneOccupancy: 32 })).toBeNull()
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
