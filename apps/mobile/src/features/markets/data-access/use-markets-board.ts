import type { MarketState } from '@angler-pocket/shared'
import { useMemo } from 'react'

import { FOLLOW_SUGGESTIONS, JUST_CLOSED_MS, MARKET_CLOCK_MS } from '@/config'
import { useAfterHours } from '@/features/after-hours/data-access/use-after-hours'
import { useAsOfLabel } from '@/features/after-hours/data-access/use-as-of-label'
import { useFollowing } from '@/features/after-hours/data-access/use-following'
import {
  buildBoard,
  buildNewsSections,
  feedMarket,
  followingList,
  mostLiquid,
  orderBoard,
} from '@/features/markets/util/market-board'
import { useRefreshAtBell } from '@/features/markets/data-access/use-refresh-at-bell'
import { type MarketHeaderText, marketHeaderText } from '@/features/markets/util/market-clock'
import { countLine, marketPhase, moversLabel, phaseNote } from '@/features/markets/util/market-phase'
import { usePortfolio } from '@/features/portfolio/data-access/use-portfolio'
import { useNow } from '@/features/shell/data-access/use-now'
import { useActiveWallet } from '@/features/wallet/data-access/active-wallet'

const NO_STATE: MarketHeaderText = { isOpen: false, title: 'Markets', label: 'No stock news right now' }
const NO_ANSWER: MarketHeaderText = { isOpen: false, title: 'Markets', label: 'Could not load the market' }

/** The header text; null while the first answer is on its way. An empty feed has no market state to name. */
function headerClock(market: MarketState | null, loaded: boolean, failed: boolean, clockMs: number) {
  if (market !== null) return marketHeaderText(market, clockMs)
  if (loaded) return NO_STATE
  return failed ? NO_ANSWER : null
}

/**
 * Everything the Markets screen shows, from the After Hours feed grouped by ticker. Recorded data (demo mode) is of the
 * time of the recording, so its clock stands at that time: the header then says what the recording said, not that the
 * exchange has opened since.
 */
export function useMarketsBoard() {
  const feed = useAfterHours()
  const { followed, toggle } = useFollowing()
  const { address } = useActiveWallet()
  const holdings = usePortfolio(address).data?.holdings
  const now = useNow(MARKET_CLOCK_MS)

  const asOf = feed.data?.asOf
  const asOfLabel = useAsOfLabel(asOf)
  const clockMs = asOfLabel !== null && asOf !== undefined ? Date.parse(asOf) : now

  const items = feed.data?.items
  const market = items === undefined ? null : feedMarket(items)
  // An empty feed names no market state; nothing is listed then, so the phase only picks an order.
  const phase = market === null ? 'closed' : marketPhase(market, clockMs, JUST_CLOSED_MS)
  const board = useMemo(() => orderBoard(buildBoard(items ?? []), phase), [items, phase])
  const news = useMemo(() => buildNewsSections(items ?? []), [items])
  const heldMints = useMemo(() => new Set((holdings ?? []).map((holding) => holding.mint)), [holdings])
  const following = useMemo(() => followingList(board, followed, heldMints), [board, followed, heldMints])
  const suggestions = useMemo(() => mostLiquid(board, FOLLOW_SUGGESTIONS), [board])

  useRefreshAtBell(market, asOfLabel === null, feed.dataUpdatedAt)
  const clock = headerClock(market, items !== undefined, feed.error !== null, clockMs)

  return {
    loaded: items !== undefined,
    error: feed.error?.error ?? null,
    isRefreshing: feed.isRefetching,
    refresh: () => void feed.refetch(),
    asOfLabel,
    clock,
    phase,
    phaseNote: market === null ? null : phaseNote(phase, market, clockMs),
    moversLabel: market === null ? null : moversLabel(phase, market),
    countLine: countLine(phase, board),
    board,
    news,
    following,
    suggestions,
    followed,
    toggleFollow: (ticker: string) => void toggle(ticker),
    now,
  }
}
