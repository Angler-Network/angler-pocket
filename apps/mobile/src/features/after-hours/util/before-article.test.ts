import { describe, expect, it } from 'vitest'

import { moveBeforeArticle } from './before-article'

const market = {
  exchange: 'XNYS',
  isOpen: false,
  lastCloseAt: '2026-12-08T21:00:00.000Z',
  lastOpenAt: '2026-12-08T14:30:00.000Z',
  nextOpenAt: '2026-12-09T14:30:00.000Z',
  nextCloseAt: '2026-12-09T21:00:00.000Z',
}

// Tuesday night: an article of Monday afternoon has the Monday close before it, an article of Tuesday morning the one of Monday too,
// and an article of Tuesday evening (after the close) has Tuesday's.
describe('moveBeforeArticle', () => {
  it.each([
    ['the close before the article is the last close', '2026-12-08T21:00:00.000Z', undefined],
    [
      'the close before the article is an earlier one',
      '2026-12-07T21:00:00.000Z',
      { label: 'On Solana since Mon close, before the article', percent: 0.21 },
    ],
  ])('when %s', (_name, closeBeforePublishAt, expected) => {
    expect(moveBeforeArticle({ closeBeforePublishAt, market, moveSinceClosePct: 0.21 }, 'America/New_York')).toEqual(
      expected,
    )
  })
})
