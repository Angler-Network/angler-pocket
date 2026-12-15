import { View } from 'react-native'

import { Text } from '@/components/ui/text'
import { Card, CardHeader } from '@/components/ui/data/card'
import { NewsRow } from '@/components/ui/data/news-row'
import { PriceSince } from '@/components/ui/data/price-since'
import { formatUsd } from '@/lib/format/format'
import { formatUtcMoment } from '@/lib/market/utc-clock'
import type { SinceAlert } from '../util/notification/alert-snapshot'

type AlertsUiSinceCardProps = {
  ticker: string
  since: SinceAlert
  /** The instant of the feed that the card was computed from. */
  checkedAt: string
  now: number
  onOpenStory: (id: string) => void
}

/**
 * What changed since the alert of a story was made: the price of the same token against the price the alert read, and the
 * stories about the stock that came after it. Each line names the instant it was read.
 */
export function AlertsUiSinceCard({ checkedAt, now, onOpenStory, since, ticker }: AlertsUiSinceCardProps) {
  const { price, stories } = since
  return (
    <Card testID="since-alert-card">
      <CardHeader meta={ticker} title="Since your alert" />
      <View className="gap-1 px-4 py-4">
        <Text className="text-caption text-app-muted">Alert created {formatUtcMoment(since.createdAt)}</Text>
        {price === null ? (
          <Text className="text-label text-app-muted">
            No price to compare yet: the feed has not been read again since the alert, or its price cannot be compared.
          </Text>
        ) : (
          <>
            <Text className="text-label">
              {formatUsd(price.fromUsd)} then, read {formatUtcMoment(price.fromAt)}
            </Text>
            <Text className="text-label">
              {formatUsd(price.toUsd)} now, read {formatUtcMoment(price.toAt)}
            </Text>
            <PriceSince changePct={price.changePct} since="since the alert" />
          </>
        )}
      </View>
      {stories.length === 0 ? (
        <View className="border-t border-app-hairline px-4 py-4">
          <Text className="text-label text-app-muted">
            No new story about {ticker} in the feed read {formatUtcMoment(checkedAt)}.
          </Text>
        </View>
      ) : (
        stories.map((story, index) => (
          <NewsRow
            chips={
              story.addedLater ? (
                <Text className="text-caption text-app-muted">Published before the alert, added later</Text>
              ) : undefined
            }
            key={story.id}
            last={index === stories.length - 1 && since.moreStories === 0}
            now={now}
            onPress={() => onOpenStory(story.id)}
            publishedAt={story.publishedAt}
            source={story.source ?? ticker}
            title={story.title}
          />
        ))
      )}
      {since.moreStories === 0 ? null : (
        <View className="border-t border-app-hairline px-4 py-3">
          <Text className="text-caption text-app-muted">
            {since.moreStories} more under More about {ticker}
          </Text>
        </View>
      )}
    </Card>
  )
}
