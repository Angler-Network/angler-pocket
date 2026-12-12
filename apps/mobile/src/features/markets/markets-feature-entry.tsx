import { useRouter } from 'expo-router'
import { useState } from 'react'
import { RefreshControl, ScrollView, View } from 'react-native'

import { useMarketsBoard } from '@/features/markets/data-access/use-markets-board'
import { MarketsUiContent } from '@/features/markets/ui/markets-ui-content'
import { MarketsUiFooter } from '@/features/markets/ui/markets-ui-footer'
import { MarketsUiPhaseNote } from '@/features/markets/ui/markets-ui-phase-note'
import { MarketsUiHeader } from '@/features/markets/ui/markets-ui-header'
import { MarketsUiSegments, type Segment } from '@/features/markets/ui/markets-ui-segments'
import { WalletFeatureChip } from '@/features/wallet/wallet-feature-chip'
import { useRefreshOnFocus } from '@/features/shell/data-access/use-refresh-on-focus'

const REFRESH_KEYS = [['after-hours']] as const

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
          countLine={board.countLine}
          trailing={<WalletFeatureChip />}
        />
        {board.phaseNote === null ? null : <MarketsUiPhaseNote text={board.phaseNote} />}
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
            moversLabel={board.moversLabel}
            phase={board.phase}
            segment={segment}
            suggestions={board.suggestions}
          />
          <MarketsUiFooter />
        </View>
      </ScrollView>
    </View>
  )
}
