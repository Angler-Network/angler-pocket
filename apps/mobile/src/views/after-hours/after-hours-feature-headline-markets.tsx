import { useHeadlineComparison } from '@/features/after-hours/data-access/use-headline-comparison'
import { AfterHoursUiHeadlineMarkets } from '@/features/after-hours/ui/venues/after-hours-ui-headline-markets'

type AfterHoursFeatureHeadlineMarketsProps = {
  ticker: string
  /** The time of the headline, ISO. */
  publishedAt: string
}

/** The two-market card under a story, or nothing: a closed comparison, a failed read and a wait show no card at all. */
export function AfterHoursFeatureHeadlineMarkets({ publishedAt, ticker }: AfterHoursFeatureHeadlineMarketsProps) {
  const comparison = useHeadlineComparison(ticker, publishedAt)
  if (comparison?.status !== 'open') return null
  return (
    <AfterHoursUiHeadlineMarkets
      endAt={comparison.endAt}
      gapPp={comparison.gapPp}
      rows={comparison.rows}
      since={comparison.since}
      startAt={comparison.startAt}
      ticker={comparison.ticker}
    />
  )
}
