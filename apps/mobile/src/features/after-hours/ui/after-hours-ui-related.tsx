import type { AfterHoursItem } from '@angler-pocket/shared'

import { Card, CardHeader } from '@/components/ui/data/card'
import { NewsRow } from '@/components/ui/data/news-row'
import { PriceSince } from '@/components/ui/data/price-since'

type AfterHoursUiRelatedProps = {
  ticker: string
  /** The other stories about the same stock. */
  items: readonly AfterHoursItem[]
  now: number
  onSelect: (id: string) => void
}

/** The other stories about the stock, as rows of the Angler news feed in a list card with their count. */
export function AfterHoursUiRelated({ items, now, onSelect, ticker }: AfterHoursUiRelatedProps) {
  if (items.length === 0) return null

  return (
    <Card>
      <CardHeader meta={String(items.length)} title={`More about ${ticker}`} />
      {items.map((item, index) => (
        <NewsRow
          chips={
            item.moveSincePublishPct === null ? undefined : (
              <PriceSince changePct={item.moveSincePublishPct} since="since the news" />
            )
          }
          key={item.id}
          last={index === items.length - 1}
          now={now}
          onPress={() => onSelect(item.id)}
          publishedAt={item.publishedAt}
          source={item.source ?? item.company}
          title={item.title}
        />
      ))}
    </Card>
  )
}
