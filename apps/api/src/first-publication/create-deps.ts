import type { CoingeckoData } from '../coingecko'
import type { Config } from '../core/config'
import { createAnglerStoryFeed, STORY_LANGUAGE } from './angler-feed'
import { createFirstPublication } from './service'
import { createUrlIndex } from './url-index'
import type { Board, FirstPublication } from '@angler-pocket/shared'

const MS_PER_HOUR = 3_600_000
const MS_PER_SECOND = 1000

/** Demo mode has no news to search: the answer is `unavailable`, and the app leaves the card out. */
export function createLiveFirstPublication(
  config: Config,
  coingecko: CoingeckoData,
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
    closes: (mint, at) => coingecko.market.minuteCloses(mint, at),
    limits: config.news,
    scope: { hours: windowHours, language: STORY_LANGUAGE },
    now: () => new Date(),
  })
}
