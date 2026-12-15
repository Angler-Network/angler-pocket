import type { AfterHoursItem } from '@angler-pocket/shared'

import { TokenLogo } from '@/components/brand/token-logo'
import { NewsRow } from '@/components/ui/data/news-row'
import { PriceSince } from '@/components/ui/data/price-since'
import { SymbolChip } from '@/components/ui/chips/symbol-chip'
import { storyMoveChips } from '@/features/after-hours/util/phase/story-chips'
import type { MarketPhase } from '@/features/after-hours/util/phase/market-phase'

type MarketsUiNewsRowProps = {
  item: AfterHoursItem
  phase: MarketPhase
  /** Epoch ms for the age. */
  now: number
  onPress: (id: string) => void
  last?: boolean
}

/** A story as a row of the Angler news feed: source and age, the headline, then the stock and its moves. */
export function MarketsUiNewsRow({ item, last, now, onPress, phase }: MarketsUiNewsRowProps) {
  return (
    <NewsRow
      chips={
        <>
          <SymbolChip symbol={item.ticker} />
          {storyMoveChips(item, phase).map(({ changePct, since }) => (
            <PriceSince changePct={changePct} key={since} since={since} />
          ))}
        </>
      }
      last={last}
      leading={<TokenLogo logoUrl={item.token.logoUrl} size="xs" symbol={item.ticker} />}
      now={now}
      onPress={() => onPress(item.id)}
      publishedAt={item.publishedAt}
      source={item.source ?? item.company}
      testID="story-row"
      title={item.title}
    />
  )
}
