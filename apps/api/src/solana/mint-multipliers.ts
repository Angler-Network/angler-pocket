import { z } from 'zod'

import { TtlCache } from '../cache'
import { UpstreamError, type Fetch } from '../upstream'
import { RPC_SERVICE, rpcRequest } from './rpc'
import { extensionSchema, scaledUiAmountOf, type ScaledUiAmount } from './scaled-ui'

// getMultipleAccounts answers for at most this many accounts.
const MAX_ACCOUNTS_PER_CALL = 100

const envelopeSchema = z.object({
  result: z.object({ value: z.array(z.unknown()) }).optional(),
  error: z.object({ message: z.string() }).optional(),
})

// An account that is not a parsed mint (a missing one, or data the node could not parse) has no scaled UI amount.
const mintSchema = z.object({
  data: z.object({
    parsed: z.object({ type: z.string(), info: z.object({ extensions: z.array(extensionSchema).optional() }) }),
  }),
})

function scaledOf(account: unknown): ScaledUiAmount | null {
  const mint = mintSchema.safeParse(account)
  return mint.success && mint.data.data.parsed.type === 'mint'
    ? scaledUiAmountOf(mint.data.data.parsed.info.extensions)
    : null
}

type RpcConfig = { url: string; timeoutMs: number; ttlMs: number; now?: () => number }

/**
 * The scaled UI amount of each mint (null for a mint without one), read from the chain in batches. A corporate action
 * moves the multiplier, so an answer is kept for `ttlMs` only. A read that fails throws: a price whose multiplier is
 * unknown can be off by the whole split.
 */
export function createMintMultipliers({ url, timeoutMs, ttlMs, now = Date.now }: RpcConfig, fetchImpl: Fetch) {
  const cache = new TtlCache<ScaledUiAmount | null>(ttlMs, now)

  async function readBatch(mints: readonly string[]): Promise<(ScaledUiAmount | null)[]> {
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

  return {
    async read(mints: readonly string[]): Promise<Map<string, ScaledUiAmount | null>> {
      const found = new Map<string, ScaledUiAmount | null>()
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
          const scaled = await readBatch(batch)
          batch.forEach((mint, i) => {
            const value = scaled[i] ?? null
            cache.set(mint, value)
            found.set(mint, value)
          })
        }),
      )
      return found
    },
  }
}

export type MintMultipliers = ReturnType<typeof createMintMultipliers>
