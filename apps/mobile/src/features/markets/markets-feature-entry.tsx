import { useLocalSearchParams, useRouter } from 'expo-router'
import { useState } from 'react'
import { RefreshControl, ScrollView, View } from 'react-native'

import { useMarketsBoard } from '@/features/markets/data-access/use-markets-board'
import { MarketsFeatureSearch } from '@/features/markets/markets-feature-search'
import { MarketsUiContent } from '@/features/markets/ui/markets-ui-content'
import { MarketsUiFooter } from '@/features/markets/ui/markets-ui-footer'
import { MarketsUiPhaseNote } from '@/features/markets/ui/header/markets-ui-phase-note'
import { MarketsUiHeader } from '@/features/markets/ui/header/markets-ui-header'
import { MarketsUiSegments, type Segment } from '@/features/markets/ui/header/markets-ui-segments'
import { MarketsUiStatusBackdrop } from '@/features/markets/ui/header/markets-ui-status-backdrop'
import { SmartWalletsFeatureEntry } from '@/features/smart-wallets/smart-wallets-feature-entry'
import { WalletFeatureChip } from '@/features/wallet/wallet-feature-chip'
import { usePullRefresh } from '@/platform/shell/use-pull-refresh'
import { useRefreshOnFocus } from '@/platform/shell/use-refresh-on-focus'

const REFRESH_KEYS = [['after-hours'], ['smart-wallets']] as const
// One scroll event a frame is enough to know whether the board has left its top.
const SCROLL_EVENT_THROTTLE_MS = 16

export function MarketsFeatureEntry() {
  const router = useRouter()
  const board = useMarketsBoard()
  const [segment, setSegment] = useState<Segment>('movers')
  // Text shared into the app that names no stock opens the search with the text in it.
  const { search: sharedSearch } = useLocalSearchParams<{ search?: string }>()
  const [searchOpened, setSearchOpened] = useState(false)
  const [scrolled, setScrolled] = useState(false)
  const searching = searchOpened || sharedSearch !== undefined
  useRefreshOnFocus(REFRESH_KEYS)
  const pull = usePullRefresh(board.refresh, board.isRefreshing)
  const openStock = (ticker: string) => router.push({ pathname: '/stock/[ticker]', params: { ticker } })

  return (
    <View className="flex-1 bg-app-panel">
      <ScrollView
        className="flex-1"
        keyboardShouldPersistTaps="handled"
        onScroll={(event) => setScrolled(event.nativeEvent.contentOffset.y > 0)}
        refreshControl={<RefreshControl onRefresh={pull.onRefresh} refreshing={pull.refreshing} />}
        scrollEventThrottle={SCROLL_EVENT_THROTTLE_MS}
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
              {segment === 'wallets' ? (
                <SmartWalletsFeatureEntry />
              ) : (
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
              )}
            </>
          )}
          <MarketsUiFooter />
        </View>
      </ScrollView>
      <MarketsUiStatusBackdrop shown={scrolled} />
    </View>
  )
}
