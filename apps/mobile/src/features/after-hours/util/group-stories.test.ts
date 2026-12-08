import type { AfterHoursItem } from '@angler-pocket/shared'
import { describe, expect, it } from 'vitest'

import { formatMoreStories, groupByTicker } from './group-stories'

const story = (id: string, ticker: string) => ({ id, ticker }) as AfterHoursItem

describe('groupByTicker', () => {
  it('leads each ticker with its first story and counts the rest, keeping the feed order', () => {
    const groups = groupByTicker([
      story('1', 'NVDA'),
      story('2', 'ORCL'),
      story('3', 'NVDA'),
      story('4', 'NVDA'),
      story('5', 'MU'),
    ])

    expect(groups.map(({ lead, more }) => [lead.id, more])).toEqual([
      ['1', 2],
      ['2', 0],
      ['5', 0],
    ])
  })

  it('returns nothing for an empty feed', () => {
    expect(groupByTicker([])).toEqual([])
  })
})

describe('formatMoreStories', () => {
  it('counts in the singular and the plural', () => {
    expect(formatMoreStories(1, 'MU')).toBe('1 more story about MU')
    expect(formatMoreStories(24, 'NVDA')).toBe('24 more stories about NVDA')
  })
})
