import { describe, expect, it } from 'vitest'

import { cleanHeadline } from '../news/headline'
import { publisherOf } from '../news/publisher'
import { readFixture } from '../demo/recorded-reads'
import { fixturesDir } from '../demo/schema'
import { AFTER_HOURS_FIXTURE, afterHoursFixtureSchema } from './demo'

const { news } = readFixture(fixturesDir, AFTER_HOURS_FIXTURE, afterHoursFixtureSchema)

describe('the recorded news', () => {
  it('reads as headlines: no wire mark, no hashtag run and no capitals only', () => {
    const headlines = news.map((item) => cleanHeadline(item.title, { summary: item.summary_short }))
    for (const headline of headlines) {
      expect(headline).not.toMatch(/^\*/)
      expect(headline).not.toMatch(/[#$]\p{L}+\s*$/u)
      expect(headline === headline.toUpperCase() && /\p{L}{4}/u.test(headline)).toBe(false)
    }
    expect(headlines).toContain('House NDAA to block Nvidia Blackwell China sales for 18 months')
  })

  it('names no channel host as the publisher', () => {
    const publishers = news.map((item) => publisherOf(item))
    expect(publishers).not.toContain('t.me')
    expect(publishers).not.toContain('x.com')
    expect(publishers).toContain('Telegram')
  })
})
