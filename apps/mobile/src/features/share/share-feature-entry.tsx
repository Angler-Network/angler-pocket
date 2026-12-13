import { Stack, useLocalSearchParams, useRouter } from 'expo-router'
import { useEffect } from 'react'
import { View } from 'react-native'

import { Text } from '@/components/text'
import { ApiUiPending } from '@/features/api/ui/api-ui-pending'
import { useMarketsBoard } from '@/features/markets/data-access/use-markets-board'
import { MarketsUiSearchResults } from '@/features/markets/ui/markets-ui-search-results'
import { useResolvedSharedText } from '@/features/share/data-access/use-resolved-shared-text'
import { ShellUiPage } from '@/features/shell/ui/shell-ui-page'

/**
 * The screen that a share opens. It finds what the shared text is about and goes there: a token, a stock, or the search
 * box with the text in it. With several stocks it stays and lists them.
 */
export function ShareFeatureEntry() {
  const { text = '' } = useLocalSearchParams<{ text?: string }>()
  const router = useRouter()
  const { error, outcome, refetch } = useResolvedSharedText(text)

  useEffect(() => {
    if (outcome === null) return
    // The share screen is replaced, so that back leads to where the user was.
    if (outcome.kind === 'token') router.replace({ pathname: '/token/[mint]', params: { mint: outcome.mint } })
    else if (outcome.kind === 'stock')
      router.replace({ pathname: '/stock/[ticker]', params: { ticker: outcome.ticker } })
    else if (outcome.kind === 'search') router.dismissTo({ pathname: '/', params: { search: outcome.text } })
  }, [outcome, router])

  return (
    <>
      <Stack.Screen options={{ title: 'Shared text' }} />
      {outcome?.kind === 'choose' ? (
        <StockChoice query={text} hits={outcome.hits} />
      ) : (
        <ShellUiPage>
          <ApiUiPending error={error} label="Looking for the stock" onRetry={refetch} subject="The stock" />
        </ShellUiPage>
      )}
    </>
  )
}

type StockChoiceProps = {
  query: string
  hits: React.ComponentProps<typeof MarketsUiSearchResults>['hits']
}

function StockChoice({ hits, query }: StockChoiceProps) {
  const router = useRouter()
  const board = useMarketsBoard()

  return (
    <ShellUiPage>
      <View className="gap-1 px-4 pt-2">
        <Text className="text-title" weight="semibold">
          Which stock?
        </Text>
        <Text className="text-label text-app-muted" numberOfLines={2}>
          {`“${query}” names more than one.`}
        </Text>
      </View>
      <MarketsUiSearchResults
        error={null}
        followed={board.followed}
        hits={hits}
        isSearching={false}
        onOpen={(ticker) => router.replace({ pathname: '/stock/[ticker]', params: { ticker } })}
        onRetry={board.refresh}
        onToggleFollow={board.toggleFollow}
        phase={board.phase}
        query={query}
        rows={board.board}
      />
    </ShellUiPage>
  )
}
