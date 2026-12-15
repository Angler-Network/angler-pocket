import { z } from 'zod'

import { TtlCache } from '../core/cache'
import { UpstreamError, type Fetch } from '../core/upstream'
import { RPC_SERVICE, rpcRequest } from './rpc'
import { extensionSchema, scaledUiAmountOf, type ScaledUiAmount } from './scaled-ui'

// getMultipleAccounts answers for at most this many accounts.
const MAX_ACCOUNTS_PER_CALL = 100

const envelopeSchema = z.object({
  result: z.object({ value: z.array(z.unknown()) }).optional(),
  error: z.object({ message: z.string() }).optional(),
})

const mintSchema = z.object({
  data: z.object({
    parsed: z.object({ type: z.string(), info: z.object({ extensions: z.array(extensionSchema).optional() }) }),
  }),
})

type Scaled = ScaledUiAmount | null

/**
 * Null for an account that does not exist and for a parsed mint without the extension. Undefined for anything else
 * (an account of another type, data the node could not parse, a state that breaks the schema): such a mint is not
 * known to be unscaled, and an 8 times wrong price must not follow from a guess.
 */
function scaledOf(account: unknown): Scaled | undefined {
  if (account === null) return null
  const mint = mintSchema.safeParse(account)
  if (!mint.success || mint.data.data.parsed.type !== 'mint') return undefined
  try {
    return scaledUiAmountOf(mint.data.data.parsed.info.extensions)
  } catch (error) {
    if (error instanceof UpstreamError) return undefined
    throw error
  }
}

type RpcConfig = { url: string; timeoutMs: number; ttlMs: number; staleMs: number; now?: () => number }

/**
 * The scaled UI amount of each mint (null for a mint without one), read from the chain in batches. A corporate action
 * moves the multiplier, so an answer is kept for `ttlMs`. When the chain cannot be read, the last good answer of a mint
 * (at most `staleMs` old) is served, and tried again after `ttlMs`: a step is evaluated by its time, so an old answer
 * stays right until a new corporate action. A mint that is not in the result is unknown: it was never read, or its
 * account is not a mint that can be read. The caller must not price it.
 */
export function createMintMultipliers({ url, timeoutMs, ttlMs, staleMs, now = Date.now }: RpcConfig, fetchImpl: Fetch) {
  const cache = new TtlCache<Scaled>(ttlMs, now)
  const lastGood = new TtlCache<Scaled>(staleMs, now)

  async function readBatch(mints: readonly string[]): Promise<(Scaled | undefined)[]> {
    const envelope = await rpcRequest({
      fetchImpl,
      url,
      timeoutMs,
      method: 'getMultipleAccounts',
      params: [mints, { encoding: 'jsonParsed' }],
      schema: envelopeSchema,
    })
    if (envelope.result?.value.length !== mints.length) {
      throw new UpstreamError(
        RPC_SERVICE,
        `${RPC_SERVICE} could not read the mints: ${envelope.error?.message ?? 'no result'}`,
      )
    }
    return envelope.result.value.map(scaledOf)
  }

  async function readBatchOrLastGood(mints: readonly string[]): Promise<(Scaled | undefined)[]> {
    try {
      return await readBatch(mints)
    } catch (error) {
      console.warn(`mint multipliers: ${error instanceof Error ? error.message : 'unknown error'}`)
      return mints.map((mint) => lastGood.get(mint))
    }
  }

  return {
    async read(mints: readonly string[]): Promise<Map<string, Scaled>> {
      const found = new Map<string, Scaled>()
      const missing: string[] = []
      for (const mint of new Set(mints)) {
        const cached = cache.get(mint)
        if (cached === undefined) missing.push(mint)
        else found.set(mint, cached)
      }
      const batches: string[][] = []
      for (let i = 0; i < missing.length; i += MAX_ACCOUNTS_PER_CALL) {
        batches.push(missing.slice(i, i + MAX_ACCOUNTS_PER_CALL))
      }
      await Promise.all(
        batches.map(async (batch) => {
          const scaled = await readBatchOrLastGood(batch)
          batch.forEach((mint, i) => {
            const value = scaled[i]
            if (value === undefined) return
            cache.set(mint, value)
            lastGood.set(mint, value)
            found.set(mint, value)
          })
        }),
      )
      return found
    },
  }
}

export type MintMultipliers = ReturnType<typeof createMintMultipliers>
