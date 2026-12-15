import { useState } from 'react'
import { Pressable, View } from 'react-native'

import { StateFrame } from '@/components/ui/feedback/state-frame'
import { Icon } from '@/components/ui/icon'
import { Text } from '@/components/ui/text'
import { Card, CardHeader } from '@/components/ui/data/card'
import { QUIET_NEWS_BELOW } from '@/config'
import { MarketsUiNewsRow } from '@/features/after-hours/ui/markets-ui-news-row'
import type { NewsSections } from '@/features/markets/util/board/market-board'
import type { MarketPhase } from '@/features/after-hours/util/phase/market-phase'
import { cn } from '@/lib/cn'

type MarketsUiNewsProps = NewsSections & {
  phase: MarketPhase
  /** Epoch ms for the ages. */
  now: number
  onOpen: (id: string) => void
}

function formatEarlier(count: number): string {
  return `Earlier this week · ${count} ${count === 1 ? 'story' : 'stories'}`
}

/** The stories since the last close, and the older ones of the feed folded away under them. */
export function MarketsUiNews({ earlier, now, onOpen, phase, recent }: MarketsUiNewsProps) {
  // With little new since the close, the older stories fill the list, so they start open.
  const quiet = recent.length < QUIET_NEWS_BELOW
  const [chosen, setChosen] = useState<boolean | null>(null)
  const showEarlier = chosen ?? quiet

  if (recent.length === 0 && earlier.length === 0) {
    return (
      <Card className="mx-4">
        <StateFrame
          framed={false}
          description="Stories about a stock with a token on Solana show here as they come out."
          icon="newspaper-outline"
          title="No news this week"
        />
      </Card>
    )
  }

  return (
    <View className="px-4 pb-4">
      <Card>
        <CardHeader meta={String(recent.length)} title="News since the close" />
        {recent.map((item) => (
          <MarketsUiNewsRow item={item} key={item.id} now={now} onPress={onOpen} phase={phase} />
        ))}
        {quiet ? (
          <Text
            className={cn('px-4 text-center text-label text-app-muted', recent.length === 0 ? 'py-6' : 'pb-3 pt-4')}
          >
            Quiet since the close.
          </Text>
        ) : null}
        {earlier.length === 0 ? null : (
          <>
            <Pressable
              accessibilityRole="button"
              accessibilityState={{ expanded: showEarlier }}
              className="min-h-12 flex-row items-center justify-between border-t border-app-hairline px-4 active:bg-app-selected"
              onPress={() => setChosen(!showEarlier)}
              testID="earlier-toggle"
            >
              <Text className="text-label text-app-muted" weight="semibold">
                {formatEarlier(earlier.length)}
              </Text>
              <Icon colorClassName="accent-app-muted" name={showEarlier ? 'chevron-up' : 'chevron-down'} size={18} />
            </Pressable>
            {showEarlier
              ? earlier.map((item) => (
                  <MarketsUiNewsRow item={item} key={item.id} now={now} onPress={onOpen} phase={phase} />
                ))
              : null}
          </>
        )}
      </Card>
    </View>
  )
}
