import { isAddress, isOffCurveAddress } from '@solana/kit'
import { z } from 'zod'

import type { Config } from '../../src/config'
import type { RawBalance } from '../../src/portfolio/types'
import { WSOL_MINT } from '../../src/solana/constants'
import { fetchJson } from '../../src/upstream'
import { RECORDER } from './config'
import { retryingFetch } from './retry'
import { createChainReader, readHeldBalances } from './wallet'

const SYSTEM_PROGRAM = '11111111111111111111111111111111'

export type NewsToken = { mint: string; symbol: string; priceUsd: number | null }
export type Candidate = { wallet: string; tokens: string[]; valueUsd: number }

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

/** The wallet that holds the most news tokens; a tie goes to the smaller total, which is the more ordinary wallet. */
export function chooseSampleWallet(candidates: readonly Candidate[], minNewsTokens: number): Candidate {
  const [best] = [...candidates].sort((a, b) => b.tokens.length - a.tokens.length || a.valueUsd - b.valueUsd)
  if (best === undefined || best.tokens.length < minNewsTokens) {
    throw new Error(`no wallet holds ${minNewsTokens} news tokens above the dust value; pass a wallet`)
  }
  return best
}

const programOwnersSchema = z.object({ value: z.array(z.object({ owner: z.string() }).nullable()) })
const rpcEnvelope = z.object({ result: z.unknown().optional(), error: z.object({ message: z.string() }).optional() })

function createRpc(config: Config) {
  const fetchImpl = retryingFetch(config.rpcTimeoutMs)
  return async function call<T>(method: string, params: unknown[], schema: z.ZodType<T>): Promise<T> {
    const envelope = await fetchJson({
      fetchImpl,
      service: 'solana-rpc',
      url: new URL(config.solanaRpcUrl),
      init: {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ jsonrpc: '2.0', id: 1, method, params }),
      },
      schema: rpcEnvelope,
      timeoutMs: config.rpcTimeoutMs,
    })
    if (envelope.error) throw new Error(`${method}: ${envelope.error.message}`)
    return schema.parse(envelope.result)
  }
}

function chunks<T>(items: readonly T[], size: number): T[][] {
  return Array.from({ length: Math.ceil(items.length / size) }, (_, i) => items.slice(i * size, (i + 1) * size))
}

/**
 * The largest holders of the news tokens, those seen most often first, that are plain wallets: owned by the system
 * program and on the curve (a program-derived address is off it).
 */
async function candidateOwners(
  config: Config,
  newsTokens: readonly NewsToken[],
  holdersOf: (mint: string) => Promise<string[]>,
): Promise<string[]> {
  const rpc = createRpc(config)
  const { rpcBatchSize, maxCandidateOwners } = RECORDER.sampleWallet
  const seen = new Map<string, number>()
  for (const { mint } of newsTokens.filter((token) => token.mint !== WSOL_MINT)) {
    for (const holder of await holdersOf(mint)) seen.set(holder, (seen.get(holder) ?? 0) + 1)
  }

  const owners = [...seen].sort((a, b) => b[1] - a[1]).map(([owner]) => owner)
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
  newsTokens: readonly NewsToken[],
  holdersOf: (mint: string) => Promise<string[]>,
): Promise<Candidate> {
  const reader = createChainReader(config)
  const candidates: Candidate[] = []
  for (const wallet of await candidateOwners(config, newsTokens, holdersOf)) {
    const balances = await readHeldBalances(reader, wallet)
    if (balances.length > RECORDER.sampleWallet.maxTokenAccounts) continue
    candidates.push({ wallet, ...heldNewsTokens(balances, newsTokens, config.portfolio.minValueUsd) })
  }
  return chooseSampleWallet(candidates, RECORDER.sampleWallet.minNewsTokens)
}
