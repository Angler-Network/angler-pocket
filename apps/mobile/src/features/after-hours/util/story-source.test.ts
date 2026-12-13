import { describe, expect, it } from 'vitest'

import { articleHost, formatPublishedUtc } from './story-source'

describe('formatPublishedUtc', () => {
  it('writes the minute in UTC whatever the zone of the phone', () => {
    expect(formatPublishedUtc('2026-12-13T14:05:41.000Z')).toBe('2026-12-13 14:05 UTC')
    expect(formatPublishedUtc('2026-12-13T23:59:00+03:00')).toBe('2026-12-13 20:59 UTC')
  })
})

describe('articleHost', () => {
  it('names the site of the article', () => {
    expect(articleHost('https://www.reuters.com/markets/us/nvidia-2026-12-12/')).toBe('reuters.com')
    expect(articleHost('http://news.example.org:8080/a?b=1')).toBe('news.example.org')
  })

  it('is null for an address without a host', () => {
    expect(articleHost('not a url')).toBeNull()
  })
})
