import type { Market } from '../coingecko/market/market'
import type { Config } from '../core/config'
import { createAnglerStoryFeed, STORY_LANGUAGE } from '../first-publication/angler-feed'
import { createFirstPublication } from '../first-publication/service'
import { createUrlIndex } from '../first-publication/url-index'
import type { Board, FirstPublication } from '@angler-pocket/shared'
import { MS_PER_HOUR, MS_PER_SECOND } from '../core/time'

/** Demo mode has no news to search: the answer is `unavailable`, and the app leaves the card out. */
export function createLiveFirstPublication(
  config: Config,
  market: Market,
  board: () => Promise<Board>,
): (key: string) => Promise<FirstPublication> {
  const { windowHours, refreshSeconds, overlapMinutes } = config.firstPublication
  const feed = createAnglerStoryFeed(config)
  return createFirstPublication({
    index: createUrlIndex({
      feed,
      windowMs: windowHours * MS_PER_HOUR,
      overlapMinutes,
      refreshMs: refreshSeconds * MS_PER_SECOND,
    }),
    feed,
    board,
    closes: (mint, at) => market.minuteCloses(mint, at),
    limits: config.news,
    scope: { hours: windowHours, language: STORY_LANGUAGE },
    now: () => new Date(),
  })
}
