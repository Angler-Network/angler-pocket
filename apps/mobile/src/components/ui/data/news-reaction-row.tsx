import type { NewsItem } from '@angler-pocket/shared'
import { openBrowserAsync } from 'expo-web-browser'

import { CoinChip } from '@/components/ui/chips/coin-chip'
import { NewsRow } from '@/components/ui/data/news-row'
import { PriceSince } from '@/components/ui/data/price-since'
import { SymbolChip } from '@/components/ui/chips/symbol-chip'

// As many coins as the terminal news card shows under a headline.
const MAX_COINS = 4

type NewsReactionRowProps = {
  item: NewsItem
  /** The token the reaction is measured for, when the caller knows it: its move follows its symbol. */
  reactionSymbol?: string
  /** Epoch ms; a prop so the row stays pure. */
  now: number
  last?: boolean
}

/**
 * A news item about a token as a row of the Angler news feed: source and age, the headline, then the token with its move
 * since the news and the other coins the story names, each on a coin chip. A tap opens the article.
 */
export function NewsReactionRow({ item, last, now, reactionSymbol }: NewsReactionRowProps) {
  const { reaction, url } = item
  const coins = item.coins.filter((coin) => coin !== reactionSymbol).slice(0, MAX_COINS)

  return (
    <NewsRow
      chips={
        <>
          {reactionSymbol === undefined ? null : <SymbolChip symbol={reactionSymbol} />}
          {reaction === null ? null : <PriceSince changePct={reaction.changePct} since="since the news" />}
          {coins.map((coin) => (
            <CoinChip key={coin} symbol={coin} />
          ))}
        </>
      }
      last={last}
      now={now}
      onPress={url === null ? undefined : () => void openBrowserAsync(url)}
      publishedAt={item.publishedAt}
      role="link"
      source={item.source}
      summary={item.summary}
      title={item.title}
    />
  )
}
