import { describe, expect, it } from 'vitest'

import { followingStatus } from './following-status'

describe('followingStatus', () => {
  it.each([
    { count: 2, on: true, checked: '2026-12-12T21:05:00.000Z', line: 'Following 2 stocks · last checked 21:05' },
    { count: 1, on: true, checked: '2026-12-12T00:07:00.000Z', line: 'Following 1 stock · last checked 00:07' },
    { count: 3, on: true, checked: null, line: 'Following 3 stocks · not checked yet' },
    { count: 2, on: false, checked: '2026-12-12T21:05:00.000Z', line: 'Following 2 stocks · alerts are off' },
    { count: 0, on: false, checked: null, line: 'Following no stocks · alerts are off' },
  ])('says "$line"', ({ checked, count, line, on }) => {
    expect(followingStatus(count, on, checked, 'UTC')).toBe(line)
  })
})
