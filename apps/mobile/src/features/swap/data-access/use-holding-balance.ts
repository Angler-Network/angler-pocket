import { useApiHealth } from '@/features/api/data-access/use-api-health'
import { usePortfolio } from '@/features/portfolio/data-access/use-portfolio'

type HoldingBalance = {
  /** What the wallet holds of the token; null when it is not known or not asked for. */
  balance: number | null
  /** True while the balance is still on its way, so the swap does not run against a guess. */
  loading: boolean
}

/**
 * What the wallet holds of a token, from the portfolio the app already loads. `mint` is null when no limit applies.
 * Recorded data (demo mode) is the portfolio of another wallet, so there the balance is not a limit.
 */
export function useHoldingBalance(wallet: string, mint: string | null): HoldingBalance {
  const { data: health } = useApiHealth()
  const portfolio = usePortfolio(mint === null ? null : wallet)
  if (mint === null) return { balance: null, loading: false }
  if (health === undefined) return { balance: null, loading: true }
  if (health.demo) return { balance: null, loading: false }
  if (portfolio.data === undefined) return { balance: null, loading: portfolio.error === null }
  return { balance: portfolio.data.holdings.find((holding) => holding.mint === mint)?.amount ?? 0, loading: false }
}
