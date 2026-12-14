import { describe, expect, it } from 'vitest'
import { formatDuration, formatDwell, percentChange, timeOf } from './format'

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
  it('takes HH:MM out of the API local string', () => {
    expect(timeOf('30/10/2026 19:36:04')).toBe('19:36')
    expect(timeOf(null)).toBe('--')
  })
})
