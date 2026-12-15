import type { NewsItem } from '@angler-pocket/shared'

import { NewsReactionRow } from '@/components/ui/data/news-reaction-row'
import { StateFrame } from '@/components/ui/feedback/state-frame'

type NewsUiListProps = {
  items: readonly NewsItem[]
  now: number
  /** Symbols by mint, to name the token of each reaction. */
  symbols: ReadonlyMap<string, string>
  /** Symbol of the chosen filter, for the empty text. */
  filterSymbol: string | null
}

/** The rows of the news card: feed rows with the move of each token since the story, or the empty state in the card. */
export function NewsUiList({ filterSymbol, items, now, symbols }: NewsUiListProps) {
  if (items.length === 0) {
    return (
      <StateFrame
        description={filterSymbol ? `No recent news about ${filterSymbol}.` : 'No recent news about your tokens.'}
        framed={false}
        icon="newspaper-outline"
        title="No news"
      />
    )
  }
  return items.map((item, index) => (
    <NewsReactionRow
      item={item}
      key={item.id}
      last={index === items.length - 1}
      now={now}
      reactionSymbol={item.reaction ? symbols.get(item.reaction.mint) : undefined}
    />
  ))
}
