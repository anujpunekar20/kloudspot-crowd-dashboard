import { expect, test } from 'vitest'
import { MAX_FAILURES, refundAttempt, takeAttempt, WINDOW_MS } from './rate-limit'

const use = (key: string, n: number, now: number) => Array.from({ length: n }, () => takeAttempt(key, now))

test('blocks after the limit, per key, until the window ends', () => {
  expect(use('a', MAX_FAILURES, 0).every(Boolean)).toBe(true)
  expect(takeAttempt('a', 1)).toBe(false)
  expect(takeAttempt('b', 1)).toBe(true) // someone else isn't affected
  expect(takeAttempt('a', WINDOW_MS - 1)).toBe(false) // blocked tries don't extend or reset the window
  expect(takeAttempt('a', WINDOW_MS)).toBe(true)
})

test('refunded attempts (successful sign-ins) never add up to a block', () => {
  for (let i = 0; i < MAX_FAILURES * 3; i++) {
    expect(takeAttempt('c', 0)).toBe(true)
    refundAttempt('c')
  }
})
