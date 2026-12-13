import type { AfterHoursItem } from '@angler-pocket/shared'
import { openBrowserAsync } from 'expo-web-browser'

import { TokenLogo } from '@/components/token-logo'
import { Card, CardHeader } from '@/components/ui/card'
import { NewsRow } from '@/components/ui/news-row'
import { PriceSince } from '@/components/ui/price-since'
import { SymbolChip } from '@/components/ui/symbol-chip'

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
    </Card>
  )
}
