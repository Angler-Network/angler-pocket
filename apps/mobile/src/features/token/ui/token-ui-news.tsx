import type { NewsItem } from '@angler-pocket/shared'

import { NewsReactionRow } from '@/components/ui/data/news-reaction-row'
import { NewsSkeleton } from '@/components/ui/feedback/news-skeleton'
import { Text } from '@/components/ui/text'
import { Card, CardHeader } from '@/components/ui/data/card'

type TokenUiNewsProps = {
  items: readonly NewsItem[]
  now: number
  status: 'loading' | 'unavailable' | 'ready'
  /** The symbol of the token, so each row names whose move it shows. */
  symbol: string | null
}

/** The news of the token as an Angler list card: "News" and the count, then feed rows with the move since each story. */
export function TokenUiNews({ items, now, status, symbol }: TokenUiNewsProps) {
  return (
    <Card>
      <CardHeader meta={status === 'ready' ? String(items.length) : undefined} title="News" />
      {status === 'loading' ? <NewsSkeleton /> : null}
      {status === 'unavailable' ? (
        <Text className="px-4 py-6 text-center text-label text-app-muted">News is unavailable right now.</Text>
      ) : null}
      {status === 'ready' && items.length === 0 ? (
        <Text className="px-4 py-6 text-center text-label text-app-muted">No recent news</Text>
      ) : null}
      {status === 'ready'
        ? items.map((item, index) => (
            <NewsReactionRow
              item={item}
              key={item.id}
              last={index === items.length - 1}
              now={now}
              reactionSymbol={symbol ?? undefined}
            />
          ))
        : null}
    </Card>
  )
}
