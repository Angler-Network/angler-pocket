import type {
  Board,
  BoardEntry,
  FirstPublication,
  FirstPublicationMove,
  FirstPublicationScope,
  Publication,
} from '@angler-pocket/shared'

import type { EquityEntity } from '../after-hours/equity-news'
import type { MinuteCloses } from '../coingecko/market/minute-closes'
import { COINGECKO_ATTRIBUTION } from '../discovery/attribution'
import type { Config } from '../core/config'
import { publisherOf } from '../news/story/publisher'
import { tickerKey } from '../ticker-map/rules'
import type { StoryFeed, StoryItem } from './angler-feed'
import { moveBetween } from './move'
import type { UrlIndex } from './url-index'

export type FirstPublicationDeps = {
  index: Pick<UrlIndex, 'find'>
  feed: Pick<StoryFeed, 'related'>
  /** The stocks that have a token with a reliable price. */
  board: () => Promise<Board>
  /** The closes of the minute before the instant and of the latest minute, from one pool of the mint. */
  closes: (mint: string, at: Date) => Promise<MinuteCloses | null>
  limits: Pick<Config['news'], 'minEntityConfidence' | 'maxEquityTags'>
  scope: FirstPublicationScope
  now: () => Date
}

function publicationOf(item: StoryItem): Publication {
  return {
    id: String(item.id),
    title: item.title.trim(),
    url: item.url ?? null,
    source: publisherOf(item),
    sourceId: item.source_id ?? null,
    canonicalId: item.canonical_id === null || item.canonical_id === undefined ? null : String(item.canonical_id),
    publishedAt: new Date(item.published_at).toISOString(),
  }
}

// A source that gives a date and no time is stored at midnight UTC. Such a time cannot say what came first, so it never
// makes a publication the earliest.
const hasTimeOfDay = (publication: Publication) => !publication.publishedAt.endsWith('T00:00:00.000Z')

// A time that is later than the clock by more than this is a source clock that is wrong: it cannot lead or end a story.
const CLOCK_SKEW_MS = 5 * 60_000
const MS_PER_HOUR = 3_600_000

/** Within the hours that the scan covers: an older row would make the card claim a story the scan did not read. */
const withinScope = (scope: FirstPublicationScope, now: Date) => (publication: Publication) => {
  const at = Date.parse(publication.publishedAt)
  return at >= now.getTime() - scope.hours * MS_PER_HOUR && at <= now.getTime() + CLOCK_SKEW_MS
}

const oldestFirst = (a: Publication, b: Publication) =>
  Date.parse(a.publishedAt) - Date.parse(b.publishedAt) || Number(a.id) - Number(b.id)

/**
 * The stock of the story: the equity that Angler is surest of on any row of it (the first row carries the tags, the
 * repeats usually carry none), of a row that is not a roundup, and that the board lists.
 */
function stockOf(rows: readonly StoryItem[], board: Board, limits: FirstPublicationDeps['limits']): BoardEntry | null {
  const tagged: EquityEntity[] = rows
    .filter((row) => row.entities.length <= limits.maxEquityTags)
    .flatMap((row) => row.entities)
    .filter((entity) => entity.confidence >= limits.minEntityConfidence)
    .sort((a, b) => b.confidence - a.confidence)
  for (const entity of tagged) {
    const found = board.items.find((entry) => tickerKey(entry.ticker) === tickerKey(entity.canonical_id))
    if (found) return found
  }
  return null
}

/** A failed price read leaves the story without its move; the story is still true. */
async function moveOf(
  deps: Pick<FirstPublicationDeps, 'closes'>,
  mint: string,
  firstAt: string,
): Promise<FirstPublicationMove | null> {
  try {
    const closes = await deps.closes(mint, new Date(firstAt))
    return closes === null ? null : moveBetween(mint, closes)
  } catch (error) {
    console.warn(`first publication move failed: ${error instanceof Error ? error.message : 'unknown error'}`)
    return null
  }
}

/**
 * What Angler holds about a link (`key`, from `normalizeUrl`): the story of the item that has the link, the oldest
 * publication of the story, and the move of the stock of the story since then. The story is the item and the rows that
 * Angler relates to it (the related list leaves the item itself out, so it is added). A link that is in no story of a
 * stock on the board has no match.
 */
export function createFirstPublication(deps: FirstPublicationDeps) {
  const { scope } = deps
  return async (key: string): Promise<FirstPublication> => {
    const found = await deps.index.find(key)
    if (found.status === 'warming') return { status: 'unavailable' }
    if (found.item === null) return { status: 'none', scope }

    const [related, board] = await Promise.all([deps.feed.related(found.item.id), deps.board()])
    const rows = [...new Map([found.item, ...related].map((row) => [row.id, row])).values()]
    const stock = stockOf(rows, board, deps.limits)
    if (stock === null) return { status: 'none', scope }

    const publications = rows
      .map(publicationOf)
      .filter(hasTimeOfDay)
      .filter(withinScope(scope, deps.now()))
      .sort(oldestFirst)
    const [earliest] = publications
    if (earliest === undefined) return { status: 'none', scope }
    return {
      status: 'matched',
      scope,
      ticker: stock.ticker,
      company: stock.company,
      shared: publicationOf(found.item),
      earliest,
      publications,
      move: await moveOf(deps, stock.token.mint, earliest.publishedAt),
      source: COINGECKO_ATTRIBUTION,
    }
  }
}
