import { StateFrame } from '@/components/ui/feedback/state-frame'

type AfterHoursUiNoReliablePriceProps = { company: string }

/** In place of the price, the chart and the buttons of a stock the backend leaves out for its price. */
export function AfterHoursUiNoReliablePrice({ company }: AfterHoursUiNoReliablePriceProps) {
  return (
    <StateFrame
      description={`${company} has no price on Solana that we trust right now, so the app shows none and offers no trade. Check again later.`}
      icon="alert-circle-outline"
      title="No reliable price on Solana right now"
    />
  )
}
