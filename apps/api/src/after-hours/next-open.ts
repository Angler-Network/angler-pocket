import type { Board, GapTrackRecord, NextOpen, NextOpenStatus } from '@angler-pocket/shared'

import type { AfterHoursDeps } from './deps'
import type { Config } from '../core/config'
import { tickerKey } from '../ticker-map/rules'
import { bellPrice } from '../gap/bell'
import { estimateGap } from '../gap/estimate'
import type { GapModel } from '../gap/model'
import type { TrackRecords } from '../gap/grade-record'

const MS_PER_HOUR = 3_600_000

type Deps = {
  board: () => Promise<Board>
  bellCandle: AfterHoursDeps['bellCandle']
  /** Null when no model is deployed. */
  model: GapModel | null
  trackRecords: TrackRecords
}

type Entry = Board['items'][number]

/**
 * Where a stock is likely to open and how the estimates of the stock have done. The inputs are the board's: the price now,
 * the price at the last close and the market state, all at the `asOf` of the board, so the demo answers as of its recording.
 * Null when the stock is not on the board (no pool, or no reliable price).
 */
export function createNextOpenService(config: Config['gap'], deps: Deps) {
  function estimateOf(entry: Entry, board: Board): Pick<NextOpen, 'status' | 'estimate' | 'inputs'> {
    const none = (status: NextOpenStatus) => ({ status, estimate: null, inputs: null })
    if (deps.model === null) return none('no-model')
    if (board.market.isOpen) return none('market-open')
    if (!entry.deepPool) return none('shallow-pool')
    const priceNowUsd = entry.token.priceUsd
    if (priceNowUsd === null) return none('not-enough-data')
    const msToOpen = Date.parse(board.market.nextOpenAt) - Date.parse(board.asOf)
    const result = estimateGap(
      { priceNowUsd, priceAtLastCloseUsd: entry.priceAtLastCloseUsd, msToOpen, ticker: entry.ticker },
      deps.model,
    )
    if (!result.ok) return none(result.reason === 'open' ? 'market-open' : 'not-enough-data')
    const { estimate } = result
    return {
      status: 'estimate',
      estimate: {
        gapPct: estimate.gapPct,
        lowPct: estimate.lowPct,
        highPct: estimate.highPct,
        n: estimate.n,
        opens: estimate.opens,
        bucket: estimate.bucket,
      },
      inputs: {
        priceAtLastCloseUsd: entry.priceAtLastCloseUsd,
        priceNowUsd,
        movePct: estimate.movePct,
        hoursToOpen: estimate.hoursToOpen,
        modelVersion: estimate.modelVersion,
      },
    }
  }

  async function lastOpenPrice(entry: Entry, board: Board): Promise<number | null> {
    const openedAt = Date.parse(board.market.lastOpenAt)
    if (Date.parse(board.asOf) - openedAt > config.gradeWindowHours * MS_PER_HOUR) return null
    try {
      return bellPrice(await deps.bellCandle(entry.token.mint, new Date(openedAt)), new Date(openedAt))
    } catch (error) {
      console.warn(`next open: the price at the bell of ${entry.ticker} is not available (${String(error)})`)
      return null
    }
  }

  return async function nextOpen(ticker: string): Promise<NextOpen | null> {
    const board = await deps.board()
    const entry = board.items.find((item) => tickerKey(item.ticker) === tickerKey(ticker))
    if (entry === undefined) return null
    const [priceUsd, own, all]: [number | null, GapTrackRecord, GapTrackRecord] = await Promise.all([
      lastOpenPrice(entry, board),
      deps.trackRecords.ticker(entry.ticker),
      deps.trackRecords.all(),
    ])
    return {
      ticker: entry.ticker,
      asOf: board.asOf,
      market: board.market,
      ...estimateOf(entry, board),
      lastOpen: { at: board.market.lastOpenAt, priceUsd },
      trackRecord: { ticker: own, all },
    }
  }
}

export type NextOpenService = ReturnType<typeof createNextOpenService>
