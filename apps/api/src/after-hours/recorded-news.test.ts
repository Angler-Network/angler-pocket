import { describe, expect, it } from 'vitest'

import { cleanHeadline } from '../news/headline'
import { namesCompany } from '../news/names-company'
import { headlineAbout } from '../news/story-about'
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

  it('keeps every story that the earlier rule kept, except four that name the company after the first sentence only', () => {
    const verdicts = news.flatMap((item) =>
      item.entities
        .filter((entity) => entity.role === 'primary')
        .map((entity) => {
          const company = { ticker: entity.canonical_id, name: entity.name }
          return {
            story: `${item.id} ${entity.canonical_id}`,
            before: namesCompany(`${item.title}. ${item.summary_short ?? ''}`, company),
            now: headlineAbout(item, company) !== null,
          }
        }),
    )
    expect(verdicts.filter(({ before, now }) => !before && now)).toEqual([])
    expect(verdicts.filter(({ before, now }) => before && !now).map(({ story }) => story)).toEqual([
      '1210741 NVDA',
      '1181522 BLK',
      '1178727 GOLD',
      '1175303 RGTI',
    ])
  })
})
