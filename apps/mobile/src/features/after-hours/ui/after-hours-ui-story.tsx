import type { AfterHoursItem } from '@angler-pocket/shared'
import { openBrowserAsync } from 'expo-web-browser'
import { Pressable } from 'react-native'

import { Icon } from '@/components/ui/icon'
import { Text } from '@/components/ui/text'
import { TokenLogo } from '@/components/brand/token-logo'
import { Card, CardHeader } from '@/components/ui/data/card'
import { NewsRow } from '@/components/ui/data/news-row'
import { PriceSince } from '@/components/ui/data/price-since'
import { SymbolChip } from '@/components/ui/chips/symbol-chip'
import { articleHost, formatPublishedUtc } from '@/features/after-hours/util/story-source'

type AfterHoursUiStoryProps = {
  item: AfterHoursItem
  /** Epoch ms; a prop so the card stays pure. */
  now: number
}

/**
 * The story the user came for, as a row of the Angler news feed in a list card: source and age, the headline, the summary,
 * then the stock and its move since the story. A tap opens the article.
 */
export function AfterHoursUiStory({ item, now }: AfterHoursUiStoryProps) {
  const { url } = item

  return (
    <Card testID="story-card">
      <CardHeader title="What happened" />
      <NewsRow
        chips={
          <>
            <SymbolChip symbol={item.ticker} />
            {item.moveSincePublishPct === null ? null : (
              <PriceSince changePct={item.moveSincePublishPct} since="since the news" />
            )}
          </>
        }
        last
        leading={<TokenLogo logoUrl={item.token.logoUrl} size="xs" symbol={item.ticker} />}
        now={now}
        onPress={url === null ? undefined : () => void openBrowserAsync(url)}
        publishedAt={item.publishedAt}
        role="link"
        source={item.source ?? item.company}
        summary={item.summary}
        title={item.title}
      />
      <Text className="border-t border-app-hairline px-4 pt-3 text-caption text-app-muted" testID="story-published">
        {`Published ${formatPublishedUtc(item.publishedAt)}`}
      </Text>
      {url === null ? null : (
        <Pressable
          accessibilityRole="link"
          className="min-h-12 flex-row items-center gap-1 px-4 active:bg-app-selected"
          onPress={() => void openBrowserAsync(url)}
          testID="story-article-link"
        >
          <Text className="text-label text-app-accent" weight="semibold">
            {`Read the original article${articleHost(url) === null ? '' : ` at ${articleHost(url)}`}`}
          </Text>
          <Icon colorClassName="accent-app-accent" name="open-outline" size={16} />
        </Pressable>
      )}
    </Card>
  )
}
