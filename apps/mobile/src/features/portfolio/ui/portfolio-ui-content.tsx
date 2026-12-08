import type { ApiResult } from '@/features/api/data-access/api-client'
import type { Portfolio } from '@angler-pocket/shared'
import { View } from 'react-native'

import { PortfolioUiError } from '@/features/portfolio/ui/portfolio-ui-error'
import { PortfolioUiHoldingsList } from '@/features/portfolio/ui/portfolio-ui-holdings-list'
import { PortfolioUiLoading } from '@/features/portfolio/ui/portfolio-ui-loading'
import { PortfolioUiSummary } from '@/features/portfolio/ui/portfolio-ui-summary'

type PortfolioUiContentProps = {
  /** undefined while the first request is in flight. */
  result: ApiResult<Portfolio> | undefined
  onRetry: () => void
}

export function PortfolioUiContent({ onRetry, result }: PortfolioUiContentProps) {
  if (result === undefined) return <PortfolioUiLoading />
  if (!result.ok) return <PortfolioUiError error={result.error} onRetry={onRetry} />

  return (
    <View className="gap-5">
      <PortfolioUiSummary portfolio={result.data} />
      <PortfolioUiHoldingsList holdings={result.data.holdings} />
    </View>
  )
}
