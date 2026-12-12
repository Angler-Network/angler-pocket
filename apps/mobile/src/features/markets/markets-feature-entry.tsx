import { useRouter } from 'expo-router'
import { useState } from 'react'
import { RefreshControl, ScrollView, View } from 'react-native'

import { useMarketsBoard } from '@/features/markets/data-access/use-markets-board'
import { MarketsUiContent } from '@/features/markets/ui/markets-ui-content'
import { MarketsUiFooter } from '@/features/markets/ui/markets-ui-footer'
import { MarketsUiHeader } from '@/features/markets/ui/markets-ui-header'
import { MarketsUiSegments, type Segment } from '@/features/markets/ui/markets-ui-segments'
import { WalletFeatureChip } from '@/features/wallet/wallet-feature-chip'
import { useRefreshOnFocus } from '@/features/shell/data-access/use-refresh-on-focus'

const REFRESH_KEYS = [['after-hours']] as const

function countLine(count: number): string | null {
  if (count === 0) return null
  return `${count} ${count === 1 ? 'stock' : 'stocks'} with news this week`
}

export function MarketsFeatureEntry() {
  const router = useRouter()
  const board = useMarketsBoard()
  const [segment, setSegment] = useState<Segment>('movers')
  useRefreshOnFocus(REFRESH_KEYS)

  return (
    <View className="flex-1 bg-app-panel">
      <ScrollView
        className="flex-1"
        refreshControl={<RefreshControl onRefresh={board.refresh} refreshing={board.isRefreshing} />}
      >
        <MarketsUiHeader
          asOfLabel={board.asOfLabel}
          clock={board.clock}
          countLine={countLine(board.board.length)}
          trailing={<WalletFeatureChip />}
        />
        <View className="w-full max-w-content self-center">
          <MarketsUiSegments onSelect={setSegment} selected={segment} />
          <MarketsUiContent
            error={board.error}
            followed={board.followed}
            following={board.following}
            loaded={board.loaded}
            news={board.news}
            now={board.now}
            onOpen={(id) => router.push({ pathname: '/after-hours/[id]', params: { id } })}
            onRetry={board.refresh}
            onToggleFollow={board.toggleFollow}
            rows={board.board}
            segment={segment}
            sinceLabel={board.sinceLabel}
            suggestions={board.suggestions}
          />
          <MarketsUiFooter />
        </View>
      </ScrollView>
    </View>
  )
}
