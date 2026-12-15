import { describe, expect, it } from 'vitest'
import { hourIn, isValidDate, previousDay, siteDayRange, timeIn, todayIn } from './time'

describe('todayIn', () => {
  const nowIST10am = Date.UTC(2026, 11, 14, 4, 30) // 10:00 in India

  it('returns the calendar date in the given timezone', () => {
    expect(todayIn('Asia/Kolkata', nowIST10am)).toBe('2026-12-14')
  })

  it('can be a day behind the viewer for sites west of them', () => {
    expect(todayIn('America/Los_Angeles', nowIST10am)).toBe('2026-12-13')
  })
})

describe('siteDayRange', () => {
  it('covers the site-local day with an inclusive end (Dubai, UTC+4)', () => {
    expect(siteDayRange('2026-10-20', 'Asia/Dubai')).toEqual({
      fromUtc: Date.UTC(2026, 9, 19, 20),
      toUtc: Date.UTC(2026, 9, 20, 20) - 1,
    })
  })

  it('handles half-hour offsets (India, UTC+5:30)', () => {
    expect(siteDayRange('2026-10-20', 'Asia/Kolkata').fromUtc).toBe(Date.UTC(2026, 9, 19, 18, 30))
  })

  it('makes the US DST-end day 25 hours long', () => {
    expect(siteDayRange('2026-11-01', 'America/Los_Angeles')).toEqual({
      fromUtc: Date.UTC(2026, 10, 1, 7),
      toUtc: Date.UTC(2026, 10, 2, 8) - 1,
    })
  })

  it('makes the US DST-start day 23 hours long', () => {
    expect(siteDayRange('2026-03-08', 'America/Los_Angeles')).toEqual({
      fromUtc: Date.UTC(2026, 2, 8, 8),
      toUtc: Date.UTC(2026, 2, 9, 7) - 1,
    })
  })

  it('matches the Figma cURL example (Tokyo)', () => {
    expect(siteDayRange('2025-12-10', 'Asia/Tokyo')).toEqual({
      fromUtc: 1765292400000,
      toUtc: 1765378799999,
    })
  })
})

describe('previousDay', () => {
  it('crosses month boundaries', () => {
    expect(previousDay('2026-10-01')).toBe('2026-09-30')
    expect(previousDay('2026-03-01')).toBe('2026-02-28')
  })
})

describe('isValidDate', () => {
  it('accepts real YYYY-MM-DD dates only', () => {
    expect(isValidDate('2026-10-20')).toBe(true)
    expect(isValidDate('2026-13-45')).toBe(false)
    expect(isValidDate('2026-02-30')).toBe(false)
    expect(isValidDate('abc')).toBe(false)
  })
})

describe('hourIn', () => {
  it("is the current hour on the site's clock, as the chart's HH:00 label", () => {
    const t = Date.UTC(2026, 11, 14, 4, 30) // 08:30 in Dubai, 10:00 in India
    expect(hourIn('Asia/Dubai', t)).toBe('08:00')
    expect(hourIn('Asia/Kolkata', t)).toBe('10:00')
    expect(hourIn('UTC', Date.UTC(2026, 0, 1, 0, 5))).toBe('00:00')
  })
})

describe('timeIn', () => {
  // A real staging entry: the API's own `entryLocal` said 10:37 (UTC) at every site.
  const entry = Date.UTC(2026, 11, 15, 10, 37)
  it("shows an instant on the site's clock", () => {
    expect(timeIn(entry, 'Asia/Dubai')).toBe('14:37')
    expect(timeIn(entry, 'Asia/Tokyo')).toBe('19:37')
    expect(timeIn(entry, 'America/Los_Angeles')).toBe('02:37')
  })
  it('follows daylight saving', () => {
    expect(timeIn(Date.UTC(2026, 6, 15, 10, 37), 'America/Los_Angeles')).toBe('03:37')
  })
  it('writes midnight as 00:00, not 24:00', () => {
    expect(timeIn(Date.UTC(2026, 11, 15, 20, 0), 'Asia/Dubai')).toBe('00:00')
  })
  it('is -- for someone still inside', () => {
    expect(timeIn(null, 'Asia/Dubai')).toBe('--')
  })
})
