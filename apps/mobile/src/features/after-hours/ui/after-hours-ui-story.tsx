import type { AfterHoursItem } from '@angler-pocket/shared'
import { openBrowserAsync } from 'expo-web-browser'
import { View } from 'react-native'

import { Button } from '@/components/button'
import { Card } from '@/components/card'
import { ChangeText } from '@/components/change-text'
import { SectionHeader } from '@/components/section-header'
import { Text } from '@/components/text'
import { sentenceCaseHeadline } from '@/lib/sentence-case'
import { formatSourceAge } from '@/lib/time-ago'

type AfterHoursUiStoryProps = {
  item: AfterHoursItem
  /** Epoch ms; a prop so the card stays pure. */
  now: number
}

/** The story the user came for: headline, who said it and when, the move since, and the way to the article. */
export function AfterHoursUiStory({ item, now }: AfterHoursUiStoryProps) {
  const { url } = item
  const headline = sentenceCaseHeadline(item.title, [item.summary ?? '', item.ticker, item.company])

  return (
    <View className="gap-2">
      <SectionHeader title="What happened" />
      <Card className="gap-2 p-4" testID="story-card">
        <Text className="text-row" weight="semibold">
          {headline}
        </Text>
        <View className="flex-row flex-wrap items-baseline gap-x-1.5">
          <Text className="text-label text-app-muted">{formatSourceAge(item.source, item.publishedAt, now)}</Text>
          {item.moveSincePublishPct === null ? null : (
            <>
              <Text className="text-label text-app-muted">·</Text>
              <ChangeText className="text-label" percent={item.moveSincePublishPct} />
              <Text className="text-label text-app-muted">since this story</Text>
            </>
          )}
        </View>
        {item.summary === null ? null : (
          <Text className="text-body text-app-muted" numberOfLines={2}>
            {item.summary}
          </Text>
        )}
        {url === null ? null : (
          <Button className="mt-1 self-end" onPress={() => void openBrowserAsync(url)} size="sm" variant="outline">
            Read the article
          </Button>
        )}
      </Card>
    </View>
  )
}
