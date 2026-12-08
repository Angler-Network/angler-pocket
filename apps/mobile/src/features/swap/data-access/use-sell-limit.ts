import type { SwapSide } from '@angler-pocket/shared'

import { useApiHealth } from '@/features/api/data-access/use-api-health'
import { usePortfolio } from '@/features/portfolio/data-access/use-portfolio'

type SellLimit = {
  /** What the wallet holds of the token; null when it is not known, or when the swap is a buy. */
  balance: number | null
  /** True while the balance is still on its way, so the swap does not run against a guess. */
  loading: boolean
}

/**
 * A sell cannot be more than the wallet holds. The balance comes from the portfolio of the wallet, which the app
 * already loads. Recorded data (demo mode) is the portfolio of another wallet, so there it is not a limit.
 */
export function useSellLimit(side: SwapSide, wallet: string, mint: string): SellLimit {
  const { data: health } = useApiHealth()
  const portfolio = usePortfolio(side === 'sell' ? wallet : null)
  if (side === 'buy') return { balance: null, loading: false }
  if (health === undefined) return { balance: null, loading: true }
  if (health.demo) return { balance: null, loading: false }
  if (portfolio.data === undefined) return { balance: null, loading: portfolio.error === null }
  return { balance: portfolio.data.holdings.find((holding) => holding.mint === mint)?.amount ?? 0, loading: false }
}
