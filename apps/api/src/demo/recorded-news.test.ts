import { describe, expect, it } from 'vitest'

import { cleanHeadline } from '../news/story/headline'
import { namesCompany } from '../news/story/names-company'
import { headlineAbout } from '../news/story/story-about'
import { publisherOf } from '../news/story/publisher'
import { readFixture } from './recorded-reads'
import { fixturesDir } from './schema'
import { AFTER_HOURS_FIXTURE, afterHoursFixtureSchema } from './after-hours'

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

  // Rules that hold for any recording: the first-sentence rule only takes stories away, and only those whose headline does
  // not name the company (the recording of 12 December 2026 drops the AMZN story about a factory blast in Serbia).
  it('drops only stories whose headline does not name the company, and adds none', () => {
    const verdicts = news.flatMap((item) =>
      item.entities
        .filter((entity) => entity.role === 'primary')
        .map((entity) => {
          const company = { ticker: entity.canonical_id, name: entity.name }
          return {
            before: namesCompany(`${item.title}. ${item.summary_short ?? ''}`, company),
            now: headlineAbout(item, company) !== null,
            inHeadline: namesCompany(item.title, company),
          }
        }),
    )
    expect(verdicts.filter(({ before, now }) => !before && now)).toEqual([])
    const dropped = verdicts.filter(({ before, now }) => before && !now)
    expect(dropped.every(({ inHeadline }) => !inHeadline)).toBe(true)
  })
})
