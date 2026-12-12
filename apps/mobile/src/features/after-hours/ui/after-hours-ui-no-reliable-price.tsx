import { EmptyState } from '@/components/empty-state'

type AfterHoursUiNoReliablePriceProps = { company: string }

/** In place of the price, the chart and the buttons of a stock the backend leaves out for its price. */
export function AfterHoursUiNoReliablePrice({ company }: AfterHoursUiNoReliablePriceProps) {
  return (
    <EmptyState
      description={`${company} has no price on Solana that we trust right now, so the app shows none and offers no trade. Check again later.`}
      icon="alert-circle-outline"
      title="No reliable price on Solana right now"
    />
  )
}
