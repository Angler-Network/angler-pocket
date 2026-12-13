import { useLocalSearchParams, useRouter } from 'expo-router'
import { useState } from 'react'
import { RefreshControl, ScrollView, View } from 'react-native'

import { useMarketsBoard } from '@/features/markets/data-access/use-markets-board'
import { MarketsFeatureSearch } from '@/features/markets/markets-feature-search'
import { MarketsUiContent } from '@/features/markets/ui/markets-ui-content'
import { MarketsUiFooter } from '@/features/markets/ui/markets-ui-footer'
import { MarketsUiPhaseNote } from '@/features/markets/ui/markets-ui-phase-note'
import { MarketsUiHeader } from '@/features/markets/ui/markets-ui-header'
import { MarketsUiSegments, type Segment } from '@/features/markets/ui/markets-ui-segments'
import { WalletFeatureChip } from '@/features/wallet/wallet-feature-chip'
import { usePullRefresh } from '@/features/shell/data-access/use-pull-refresh'
import { useRefreshOnFocus } from '@/features/shell/data-access/use-refresh-on-focus'

const REFRESH_KEYS = [['after-hours']] as const

export function MarketsFeatureEntry() {
  const router = useRouter()
  const board = useMarketsBoard()
  const [segment, setSegment] = useState<Segment>('movers')
  // Text shared into the app that names no stock opens the search with the text in it.
  const { search: sharedSearch } = useLocalSearchParams<{ search?: string }>()
  const [searchOpened, setSearchOpened] = useState(false)
  const searching = searchOpened || sharedSearch !== undefined
  useRefreshOnFocus(REFRESH_KEYS)
  const pull = usePullRefresh(board.refresh, board.isRefreshing)
  const openStock = (ticker: string) => router.push({ pathname: '/stock/[ticker]', params: { ticker } })

  return (
    <View className="flex-1 bg-app-panel">
      <ScrollView
        className="flex-1"
        keyboardShouldPersistTaps="handled"
        refreshControl={<RefreshControl onRefresh={pull.onRefresh} refreshing={pull.refreshing} />}
      >
        <MarketsUiHeader
          asOfLabel={board.asOfLabel}
          clock={board.clock}
          countLine={board.countLine}
          onSearch={() => setSearchOpened(true)}
          trailing={<WalletFeatureChip />}
          updatedLine={board.updatedLine}
        />
        {board.phaseNote === null ? null : <MarketsUiPhaseNote text={board.phaseNote} />}
        <View className="w-full max-w-content self-center">
          {searching ? (
            <MarketsFeatureSearch
              followed={board.followed}
              initialText={sharedSearch}
              key={sharedSearch ?? ''}
              onClose={() => {
                setSearchOpened(false)
                router.setParams({ search: undefined })
              }}
              onOpen={openStock}
              onToggleFollow={board.toggleFollow}
              phase={board.phase}
              rows={board.board}
            />
          ) : (
            <>
              <MarketsUiSegments onSelect={setSegment} selected={segment} />
              <MarketsUiContent
                error={board.error}
                followed={board.followed}
                following={board.following}
                loaded={board.loaded}
                moversLabel={board.moversLabel}
                news={board.news}
                newsLoaded={board.newsLoaded}
                now={board.now}
                onOpenStock={openStock}
                onOpenStory={(id) => router.push({ pathname: '/after-hours/[id]', params: { id } })}
                onRetry={board.refresh}
                onToggleFollow={board.toggleFollow}
                phase={board.phase}
                rows={board.board}
                segment={segment}
                suggestions={board.suggestions}
              />
            </>
          )}
          <MarketsUiFooter />
        </View>
      </ScrollView>
    </View>
  )
}
