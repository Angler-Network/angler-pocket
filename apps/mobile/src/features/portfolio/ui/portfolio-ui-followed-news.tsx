import type { AfterHoursItem } from '@angler-pocket/shared'
import { Card, CardHeader } from '@/components/ui/data/card'
import { Text } from '@/components/ui/text'
import { MarketsUiNewsRow } from '@/features/after-hours/ui/markets-ui-news-row'
import type { MarketPhase } from '@/features/after-hours/util/phase/market-phase'

type PortfolioUiFollowedNewsProps = {
  /** Newest first. */
  items: readonly AfterHoursItem[]
  /** How many stocks the user follows. */
  followedCount: number
  phase: MarketPhase
  /** Epoch ms for the ages. */
  now: number
  onOpen: (id: string) => void
}

/** What a wallet with no holdings reads instead of the news about them: the stories of the stocks it follows. */
export function PortfolioUiFollowedNews({ followedCount, items, now, onOpen, phase }: PortfolioUiFollowedNewsProps) {
  return (
    <Card>
      <CardHeader meta={String(items.length)} title="News about stocks you follow" />
      {items.length === 0 ? (
        <Text className="px-4 py-4 text-label text-app-muted">
          {followedCount === 0
            ? 'Follow a stock and its news shows here.'
            : 'No news about the stocks you follow right now.'}
        </Text>
      ) : (
        items.map((item, index) => (
          <MarketsUiNewsRow
            item={item}
            key={item.id}
            last={index === items.length - 1}
            now={now}
            onPress={onOpen}
            phase={phase}
          />
        ))
      )}
    </Card>
  )
}
