import type { Holding, Portfolio } from '@angler-pocket/shared'

import { SKR_MINT, WSOL_MINT } from '../solana/constants'
import type { RawBalance, SnapshotMap, TokenSnapshot } from '../core/token-types'
import type { PortfolioRules } from './types'

const NATIVE_SOL = { symbol: 'SOL', name: 'Solana' }
const SHORT_MINT_LENGTH = 4

type BuildInput = {
  wallet: string
  balances: readonly RawBalance[]
  snapshots: SnapshotMap
  rules: PortfolioRules
  now: Date
}

function sumByMint(balances: readonly RawBalance[]): Map<string, number> {
  const totals = new Map<string, number>()
  for (const { mint, amount } of balances) {
    if (Number.isFinite(amount) && amount > 0) totals.set(mint, (totals.get(mint) ?? 0) + amount)
  }
  return totals
}

function toHolding(mint: string, amount: number, snapshot: TokenSnapshot | undefined): Holding {
  const identity = mint === WSOL_MINT ? NATIVE_SOL : undefined
  const priceUsd = snapshot?.priceUsd ?? null
  return {
    mint,
    symbol: identity?.symbol ?? snapshot?.symbol ?? mint.slice(0, SHORT_MINT_LENGTH),
    name: identity?.name ?? snapshot?.name ?? mint,
    logoUrl: snapshot?.logoUrl ?? null,
    amount,
    priceUsd,
    valueUsd: priceUsd === null ? null : amount * priceUsd,
    change24hPct: snapshot?.change24hPct ?? null,
  }
}

function isSpam(holding: Holding, snapshot: TokenSnapshot | null, rules: PortfolioRules): boolean {
  if (snapshot === null || holding.valueUsd === null) return true
  if (snapshot.reserveUsd !== null && snapshot.reserveUsd < rules.minLiquidityUsd) return true
  return holding.valueUsd < rules.minValueUsd
}

function byValueDescending(a: Holding, b: Holding): number {
  if (a.valueUsd === b.valueUsd) return 0
  if (a.valueUsd === null) return 1
  if (b.valueUsd === null) return -1
  return b.valueUsd - a.valueUsd
}

function dayChange(holdings: readonly Holding[]): { usd: number; pct: number | null } {
  let usd = 0
  let previousValue = 0
  for (const { valueUsd, change24hPct } of holdings) {
    if (valueUsd === null || change24hPct === null || change24hPct <= -100) continue
    const previous = valueUsd / (1 + change24hPct / 100)
    usd += valueUsd - previous
    previousValue += previous
  }
  return { usd, pct: previousValue > 0 ? (usd / previousValue) * 100 : null }
}

export function buildPortfolio({ wallet, balances, snapshots, rules, now }: BuildInput): Portfolio {
  const holdings: Holding[] = []
  for (const [mint, amount] of sumByMint(balances)) {
    const known = snapshots.get(mint)
    const holding = toHolding(mint, amount, known ?? undefined)
    // known === undefined: pricing failed for this mint, so keep it unpriced instead of calling it spam.
    // SKR is never dust or illiquid for a Seeker owner: the dust and liquidity rules skip it.
    if (known !== undefined && mint !== SKR_MINT && isSpam(holding, known, rules)) continue
    holdings.push(holding)
  }
  holdings.sort(byValueDescending)

  const change = dayChange(holdings)
  return {
    wallet,
    totalValueUsd: holdings.reduce((total, holding) => total + (holding.valueUsd ?? 0), 0),
    change24hUsd: change.usd,
    change24hPct: change.pct,
    holdings,
    updatedAt: now.toISOString(),
  }
}
