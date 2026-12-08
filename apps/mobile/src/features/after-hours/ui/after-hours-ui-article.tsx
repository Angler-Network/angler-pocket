import type { AfterHoursItem } from '@angler-pocket/shared'
import { Button } from 'heroui-native/button'
import { openBrowserAsync } from 'expo-web-browser'
import { View } from 'react-native'

import { Card } from '@/components/card'
import { SectionHeader } from '@/components/section-header'
import { Text } from '@/components/text'
import { formatTimeAgo } from '@/lib/time-ago'

type AfterHoursUiArticleProps = {
  item: AfterHoursItem
  /** Epoch ms; a prop so the article stays pure. */
  now: number
}

export function AfterHoursUiArticle({ item, now }: AfterHoursUiArticleProps) {
  const { url } = item
  const meta = [item.source, formatTimeAgo(item.publishedAt, now)].filter((part) => part !== null).join(' · ')

  return (
    <View className="gap-2">
      <SectionHeader title="News" />
      <Card className="gap-2 p-4">
        <Text weight="semibold">{item.title}</Text>
        {item.summary === null ? null : <Text className="text-sm leading-5 text-app-muted">{item.summary}</Text>}
        <Text className="text-xs text-app-faint">{meta}</Text>
        {url === null ? null : (
          <Button className="mt-1" onPress={() => void openBrowserAsync(url)} size="sm" variant="outline">
            Read the article
          </Button>
        )}
      </Card>
    </View>
  )
}
