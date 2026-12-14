import { z } from 'zod'

import { LAMPORTS_PER_SOL, WSOL_MINT } from '../solana/constants'

const tokenBalanceSchema = z.object({
  mint: z.string(),
  owner: z.string().optional(),
  uiTokenAmount: z.object({ amount: z.string(), decimals: z.number().int().nonnegative() }),
})

/** The part of a `getTransaction` answer (encoding jsonParsed) that decides whether the wallet bought something. */
export const rpcTransactionSchema = z.object({
  blockTime: z.number().int().nullable(),
  transaction: z.object({
    signatures: z.array(z.string()).min(1),
    message: z.object({ accountKeys: z.array(z.union([z.string(), z.object({ pubkey: z.string() })])) }),
  }),
  meta: z.object({
    err: z.unknown().nullable(),
    fee: z.number().int().nonnegative(),
    preBalances: z.array(z.number()),
    postBalances: z.array(z.number()),
    preTokenBalances: z.array(tokenBalanceSchema).nullish(),
    postTokenBalances: z.array(tokenBalanceSchema).nullish(),
  }),
})
export type RpcTransaction = z.infer<typeof rpcTransactionSchema>

/** What the wallet gave and got in one transaction, before any price is put on it. */
export type ParsedBuy = {
  wallet: string
  signature: string
  /** The block time, as an ISO time in UTC. */
  at: string
  mint: string
  /** The USD value of the stablecoins that the wallet gave. */
  paidStableUsd: number
  /** The SOL that the wallet gave: its lamports (the fee left out) and its wrapped SOL. */
  paidSol: number
  /** The wallet got more than one token: what it gave cannot be told apart between them. */
  sharedPayment: boolean
}

/** Every mint that has a token balance in the transaction, before or after it. */
export function mintsOf(tx: RpcTransaction): string[] {
  const balances = [...(tx.meta.preTokenBalances ?? []), ...(tx.meta.postTokenBalances ?? [])]
  return [...new Set(balances.map((balance) => balance.mint))]
}

function rawToUi({ amount, decimals }: { amount: string; decimals: number }): number {
  return Number(amount) / 10 ** decimals
}

/** The change of the token balance of the wallet in this transaction, by mint, over all its token accounts. */
function tokenChanges(tx: RpcTransaction, wallet: string): Map<string, number> {
  const changes = new Map<string, number>()
  const add = (balances: RpcTransaction['meta']['preTokenBalances'], sign: 1 | -1) => {
    for (const balance of balances ?? []) {
      if (balance.owner !== wallet) continue
      changes.set(balance.mint, (changes.get(balance.mint) ?? 0) + sign * rawToUi(balance.uiTokenAmount))
    }
  }
  add(tx.meta.postTokenBalances, 1)
  add(tx.meta.preTokenBalances, -1)
  return changes
}

/** The lamports that the wallet gave in this transaction, as a positive number; the fee is not counted. */
function lamportsGiven(tx: RpcTransaction, wallet: string): number {
  const keys = tx.transaction.message.accountKeys.map((key) => (typeof key === 'string' ? key : key.pubkey))
  const index = keys.indexOf(wallet)
  const pre = tx.meta.preBalances[index]
  const post = tx.meta.postBalances[index]
  if (index < 0 || pre === undefined || post === undefined) return 0
  const feePaidByWallet = index === 0 ? tx.meta.fee : 0
  return Math.max(0, pre - post - feePaidByWallet)
}

/**
 * The buys of `wallet` in a transaction: a token whose balance of the wallet grew while the wallet gave a quote asset (a
 * stablecoin or SOL). A failed transaction, a sell and a transfer that gave nothing have none. A quote asset is never
 * the bought token. `isStable` says which mints are stablecoins. The SOL given includes the rent of a token account that
 * the transaction opened for the wallet.
 */
export function parseBuys(tx: RpcTransaction, wallet: string, isStable: (mint: string) => boolean): ParsedBuy[] {
  const signature = tx.transaction.signatures[0]
  if (tx.meta.err !== null || tx.blockTime === null || signature === undefined) return []

  const changes = tokenChanges(tx, wallet)
  let paidStableUsd = 0
  let paidSol = lamportsGiven(tx, wallet) / LAMPORTS_PER_SOL
  const bought: string[] = []
  for (const [mint, change] of changes) {
    if (isStable(mint)) paidStableUsd += Math.max(0, -change)
    else if (mint === WSOL_MINT) paidSol += Math.max(0, -change)
    else if (change > 0) bought.push(mint)
  }
  if (paidStableUsd === 0 && paidSol === 0) return []

  const at = new Date(tx.blockTime * 1000).toISOString()
  return bought.map((mint) => ({
    wallet,
    signature,
    at,
    mint,
    paidStableUsd,
    paidSol,
    sharedPayment: bought.length > 1,
  }))
}

/** What the buy cost in USD: the stablecoins plus the SOL at `solPriceUsd`. Null when that is not known. */
export function amountUsdOf(buy: ParsedBuy, solPriceUsd: number | null): number | null {
  if (buy.sharedPayment) return null
  if (buy.paidSol === 0) return buy.paidStableUsd
  return solPriceUsd === null ? null : buy.paidStableUsd + buy.paidSol * solPriceUsd
}
