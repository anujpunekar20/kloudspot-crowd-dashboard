import { describe, expect, it } from 'vitest'
import { formatDate, formatDuration, formatDwell, percentChange, soFar, timeOf } from './format'

describe('percentChange', () => {
  it('rounds the change against the previous value', () => {
    expect(percentChange(110, 100)).toBe(10)
    expect(percentChange(90, 100)).toBe(-10)
  })
  it('is null when there is nothing to compare against', () => {
    expect(percentChange(5, 0)).toBeNull()
    expect(percentChange(0, 0)).toBeNull()
  })
})

describe('formatDwell', () => {
  it('formats fractional minutes as min and sec', () => {
    expect(formatDwell(8.5)).toBe('08min 30sec')
    expect(formatDwell(0)).toBe('00min 00sec')
    expect(formatDwell(75.25)).toBe('75min 15sec')
  })
})

describe('formatDuration', () => {
  it('formats minutes as HH:MM, and -- for open visits', () => {
    expect(formatDuration(20)).toBe('00:20')
    expect(formatDuration(135)).toBe('02:15')
    expect(formatDuration(null)).toBe('--')
  })
})

describe('timeOf', () => {
  it('takes HH:MM out of a chart bucket\'s local string', () => {
    expect(timeOf('30/10/2026 19:00:00')).toBe('19:00')
  })
})

describe('formatDate', () => {
  it('writes a calendar date out, whatever timezone the server is in', () => {
    expect(formatDate('2026-12-15')).toBe('15 Dec 2026')
    expect(formatDate('2026-01-01')).toBe('1 Jan 2026')
  })
})

describe('soFar', () => {
  it("keeps past hours and the current one, and blanks today's future hours", () => {
    expect(soFar('13:00', 106.6, '14:00')).toBe(107)
    expect(soFar('14:00', 121.2, '14:00')).toBe(121)
    expect(soFar('15:00', 0, '14:00')).toBeNull()
  })
  it('keeps every hour of a past day, including real zeros', () => {
    expect(soFar('23:00', 0)).toBe(0)
  })
})
