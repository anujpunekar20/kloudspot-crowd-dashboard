import { describe, expect, it } from 'vitest'
import { pageWindow } from './pages'

describe('pageWindow', () => {
  it('lists every page when there are few', () => {
    expect(pageWindow(1, 1)).toEqual([1])
    expect(pageWindow(2, 5)).toEqual([1, 2, 3, 4, 5])
  })
  it('shows five pages around the current one, plus first and last', () => {
    expect(pageWindow(10, 744)).toEqual([1, 'gap', 8, 9, 10, 11, 12, 'gap', 744])
  })
  it('slides the window inward at the edges', () => {
    expect(pageWindow(1, 744)).toEqual([1, 2, 3, 4, 5, 'gap', 744])
    expect(pageWindow(744, 744)).toEqual([1, 'gap', 740, 741, 742, 743, 744])
  })
  it('never shows a gap that hides nothing', () => {
    expect(pageWindow(4, 744)).toEqual([1, 2, 3, 4, 5, 6, 'gap', 744])
  })
  it('is empty when there are no pages', () => {
    expect(pageWindow(1, 0)).toEqual([])
  })
})
