import { describe, expect, it } from 'vitest'
import type { Site } from './kloudspot'
import { todayIn } from './time'
import { parseView, viewHref } from './view'

const site = (siteId: string, timezone: string): Site =>
  ({ siteId, name: siteId, city: '', country: '', timezone, zones: [] })
const A = site('A', 'Asia/Dubai')
const B = site('B', 'America/Los_Angeles')
const sites = [A, B]
const now = Date.UTC(2026, 11, 14, 4, 30)

describe('parseView', () => {
  it('defaults to the first site, today in its timezone, page 1', () => {
    expect(parseView({}, sites, now)).toEqual({ site: A, date: todayIn('Asia/Dubai', now), page: 1 })
  })
  it("uses the chosen site's timezone for today", () => {
    expect(parseView({ site: 'B' }, sites, now).date).toBe(todayIn('America/Los_Angeles', now))
  })
  it('falls back on hand-edited values instead of crashing', () => {
    expect(parseView({ site: 'bogus' }, sites, now).site).toBe(A)
    expect(parseView({ date: '2026-13-45' }, sites, now).date).toBe(todayIn('Asia/Dubai', now))
    expect(parseView({ page: 'abc' }, sites, now).page).toBe(1)
    expect(parseView({ page: '0' }, sites, now).page).toBe(1)
    expect(parseView({ page: '2.5' }, sites, now).page).toBe(1)
  })
  it('keeps valid values', () => {
    expect(parseView({ site: 'B', date: '2026-10-20', page: '3' }, sites, now))
      .toEqual({ site: B, date: '2026-10-20', page: 3 })
  })
  it('takes the first value of a repeated param', () => {
    expect(parseView({ page: ['4', '9'] }, sites, now).page).toBe(4)
  })
})

describe('viewHref', () => {
  it('builds a URL with site, date and page', () => {
    expect(viewHref('/entries', { siteId: 'B', date: '2026-10-20', page: 2 }))
      .toBe('/entries?site=B&date=2026-10-20&page=2')
  })
  it('leaves page out when it is not given', () => {
    expect(viewHref('/dashboard', { siteId: 'B', date: '2026-10-20' })).toBe('/dashboard?site=B&date=2026-10-20')
  })
})
