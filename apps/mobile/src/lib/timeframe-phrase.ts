import type { OhlcvTimeframe } from '@angler-pocket/shared'

/** What a move is measured over, after the move: "-3.07% past week". One wording for the token and the stock screen. */
export const timeframePhrase: Record<OhlcvTimeframe, string> = {
  '1h': 'past hour',
  '24h': 'past day',
  '7d': 'past week',
  '30d': 'past month',
  '90d': 'past 3 months',
}
