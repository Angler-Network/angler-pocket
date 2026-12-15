import { SKR_MINT } from '@angler-pocket/shared'
import { isAddress, isOffCurveAddress } from '@solana/kit'
import { z } from 'zod'

import type { Config } from '../../../src/core/config'
import type { RawBalance } from '../../../src/core/token-types'
import { WSOL_MINT } from '../../../src/solana/constants'
import { rpcEnvelopeSchema, rpcRequest } from '../../../src/solana/rpc'
import { RECORDER } from '../config'
import { retryingFetch } from '../retry'
import { createChainReader, readHeldBalances } from '../reads/wallet'

const SYSTEM_PROGRAM = '11111111111111111111111111111111'

export type NewsToken = { mint: string; symbol: string; priceUsd: number | null }
/**
 * `stocks` are the tokenized stocks the wallet holds, `tokens` the news tokens; `valueUsd` adds up both. `holdsSkr` lets
 * the Seeker card show a value.
 */
export type Candidate = { wallet: string; stocks: string[]; tokens: string[]; valueUsd: number; holdsSkr: boolean }

/** The news tokens that the balances hold above the dust value, and what they are worth. */
export function heldNewsTokens(
  balances: readonly RawBalance[],
  newsTokens: readonly NewsToken[],
  minValueUsd: number,
): Pick<Candidate, 'tokens' | 'valueUsd'> {
  const amounts = new Map(balances.map(({ mint, amount }) => [mint, amount]))
  let valueUsd = 0
  const tokens: string[] = []
  for (const token of newsTokens) {
    const value = (amounts.get(token.mint) ?? 0) * (token.priceUsd ?? 0)
    if (value < minValueUsd) continue
    tokens.push(token.symbol)
    valueUsd += value
  }
  return { tokens, valueUsd }
}

/**
 * The sample wallet has to show the wallet side and the After Hours side together: it holds a tokenized stock and at least
 * `minNewsTokens` news tokens. Of those: a believable wallet (worth at most `maxValueUsd`) first, then the most tokenized
 * stocks, then one that holds SKR, then the most news tokens; a tie goes to the smaller total, the more ordinary wallet.
 */
export function chooseSampleWallet(
  candidates: readonly Candidate[],
  { maxValueUsd, minNewsTokens }: { maxValueUsd: number; minNewsTokens: number },
): Candidate {
  const withStock = candidates.filter((candidate) => candidate.stocks.length > 0)
  if (withStock.length === 0) throw new Error('no wallet holds a tokenized stock above the dust value; pass a wallet')
  const believable = (candidate: Candidate) => Number(candidate.valueUsd <= maxValueUsd)
  const [best] = withStock
    .filter((candidate) => candidate.tokens.length >= minNewsTokens)
    .sort(
      (a, b) =>
        believable(b) - believable(a) ||
        b.stocks.length - a.stocks.length ||
        Number(b.holdsSkr) - Number(a.holdsSkr) ||
        b.tokens.length - a.tokens.length ||
        a.valueUsd - b.valueUsd,
    )
  if (best === undefined)
    throw new Error(`no wallet holds ${minNewsTokens} news tokens above the dust value; pass a wallet`)
  return best
}

const programOwnersSchema = z.object({ value: z.array(z.object({ owner: z.string() }).nullable()) })

function createRpc(config: Config) {
  const fetchImpl = retryingFetch(config.rpcTimeoutMs)
  return async function call<T>(method: string, params: unknown[], schema: z.ZodType<T>): Promise<T> {
    const envelope = await rpcRequest({
      fetchImpl,
      url: config.solanaRpcUrl,
      timeoutMs: config.rpcTimeoutMs,
      method,
      params,
      schema: rpcEnvelopeSchema,
    })
    if (envelope.error) throw new Error(`${method}: ${envelope.error.message}`)
    return schema.parse(envelope.result)
  }
}

function chunks<T>(items: readonly T[], size: number): T[][] {
  return Array.from({ length: Math.ceil(items.length / size) }, (_, i) => items.slice(i * size, (i + 1) * size))
}

/**
 * The largest holders of the tokenized stocks and the news tokens, the holders of most stocks first and then those seen
 * most often, that are plain wallets: owned by the system program and on the curve (a program-derived address is off it).
 */
async function candidateOwners(
  config: Config,
  stockTokens: readonly NewsToken[],
  newsTokens: readonly NewsToken[],
  holdersOf: (mint: string) => Promise<string[]>,
): Promise<string[]> {
  const rpc = createRpc(config)
  const { rpcBatchSize, maxCandidateOwners } = RECORDER.sampleWallet
  const seen = new Map<string, { stocks: number; all: number }>()
  const count = async (tokens: readonly NewsToken[], isStock: boolean) => {
    for (const { mint } of tokens.filter((token) => token.mint !== WSOL_MINT)) {
      for (const holder of await holdersOf(mint)) {
        const known = seen.get(holder) ?? { stocks: 0, all: 0 }
        seen.set(holder, { stocks: known.stocks + (isStock ? 1 : 0), all: known.all + 1 })
      }
    }
  }
  await count(stockTokens, true)
  await count(newsTokens, false)

  const owners = [...seen].sort((a, b) => b[1].stocks - a[1].stocks || b[1].all - a[1].all).map(([owner]) => owner)
  const plain: string[] = []
  for (const batch of chunks(owners, rpcBatchSize)) {
    const { value } = await rpc('getMultipleAccounts', [batch, { encoding: 'base64' }], programOwnersSchema)
    batch.forEach((owner, i) => {
      if (value[i]?.owner === SYSTEM_PROGRAM && isAddress(owner) && !isOffCurveAddress(owner)) plain.push(owner)
    })
  }
  return plain.slice(0, maxCandidateOwners)
}

/** Picks the sample wallet from chain data: nobody is named in the code. */
export async function pickSampleWallet(
  config: Config,
  stockTokens: readonly NewsToken[],
  newsTokens: readonly NewsToken[],
  holdersOf: (mint: string) => Promise<string[]>,
): Promise<Candidate> {
  const reader = createChainReader(config)
  const candidates: Candidate[] = []
  for (const wallet of await candidateOwners(config, stockTokens, newsTokens, holdersOf)) {
    const balances = await readHeldBalances(reader, wallet)
    if (balances.length > RECORDER.sampleWallet.maxTokenAccounts) continue
    const { tokens } = heldNewsTokens(balances, newsTokens, config.portfolio.minValueUsd)
    const stocks = heldNewsTokens(balances, stockTokens, config.portfolio.minValueUsd)
    candidates.push({
      wallet,
      stocks: stocks.tokens,
      tokens,
      valueUsd: heldNewsTokens(balances, [...newsTokens, ...stockTokens], config.portfolio.minValueUsd).valueUsd,
      holdsSkr: balances.some(({ amount, mint }) => mint === SKR_MINT && amount > 0),
    })
  }
  return chooseSampleWallet(candidates, RECORDER.sampleWallet)
}
