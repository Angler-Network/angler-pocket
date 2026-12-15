import { solanaAddressSchema } from '@angler-pocket/shared'
import { Stack, useLocalSearchParams } from 'expo-router'
import { RefreshControl } from 'react-native'

import { StateFrame } from '@/components/ui/feedback/state-frame'
import { NEWS_CLOCK_MS } from '@/config'
import { ShellUiPage } from '@/components/shell/shell-ui-page'
import { useCachedHolding } from '@/features/token/data-access/use-cached-holding'
import { useTokenIdentity } from '@/features/token/data-access/use-token-identity'
import { useNow } from '@/platform/shell/use-now'
import { useTokenNews } from '@/features/token/data-access/use-token-news'
import { useTokenPriceView } from '@/features/token/data-access/use-token-price-view'
import { TokenUiNews } from '@/features/token/ui/token-ui-news'
import { TokenUiPriceSection } from '@/features/token/ui/token-ui-price-section'
import { holdingLine } from '@/features/token/util/holding-line'
import { amountKindOf } from '@/features/swap/util/amount/amount-text'

type TokenParams = { mint?: string }

export function TokenFeatureEntry() {
  const params = useLocalSearchParams<TokenParams>()
  const mint = solanaAddressSchema.safeParse(params.mint)

  if (!mint.success) {
    return (
      <ShellUiPage>
        <StateFrame
          description="This link does not point to a Solana token."
          icon="alert-circle-outline"
          title="Unknown token"
        />
      </ShellUiPage>
    )
  }
  return <TokenScreen key={mint.data} mint={mint.data} />
}

function TokenScreen({ mint }: { mint: string }) {
  const holding = useCachedHolding(mint)
  const identity = useTokenIdentity(mint)
  const price = useTokenPriceView(mint, {
    priceUsd: holding?.priceUsd ?? null,
    change24hPct: holding?.change24hPct ?? null,
  })
  const news = useTokenNews(mint)
  const now = useNow(NEWS_CLOCK_MS)

  const newsItems = news.data?.items ?? []
  const newsStatus = news.data !== undefined ? 'ready' : news.error === null ? 'loading' : 'unavailable'

  return (
    <ShellUiPage
      refreshControl={
        <RefreshControl
          onRefresh={() => {
            price.refetch()
            void news.refetch()
          }}
          refreshing={price.isRefetching || news.isRefetching}
        />
      }
    >
      {identity.name === null ? null : <Stack.Screen options={{ title: identity.name }} />}
      <TokenUiPriceSection
        {...price.section}
        holding={
          holding === undefined
            ? null
            : holdingLine({ ...holding, symbol: identity.symbol ?? holding.symbol }, amountKindOf(holding.symbol))
        }
        mint={mint}
        symbol={identity.symbol}
      />
      <TokenUiNews items={newsItems} now={now} status={newsStatus} symbol={holding?.symbol ?? null} />
    </ShellUiPage>
  )
}
