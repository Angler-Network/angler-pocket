import { z } from 'zod'

import { RPC_SERVICE, rpcRequest } from '../solana/rpc'
import { extensionSchema, multiplierAt, scaledUiAmountOf, type Extension } from '../solana/scaled-ui'
import { UpstreamError, type Fetch } from '../core/upstream'
import { SwapRefused } from './refused'

// The multiplier of a scaled mint moves with corporate actions, so it is read again when the saved one is this old.
const MULTIPLIER_MAX_AGE_MS = 60_000

const transferHookSchema = z.object({ programId: z.string().nullable() })
const pausableSchema = z.object({ paused: z.boolean() })

const accountSchema = z.object({
  result: z
    .object({
      value: z
        .object({
          data: z.object({
            parsed: z.object({
              type: z.string(),
              info: z.object({
                decimals: z.number().int().min(0).max(30).optional(),
                extensions: z.array(extensionSchema).optional(),
              }),
            }),
          }),
        })
        .nullable(),
    })
    .optional(),
  error: z.object({ message: z.string() }).optional(),
})

/**
 * Whether the transfers of this mint move the amount that is quoted. A transfer fee takes part of it; a transfer hook
 * with a program runs code the swap route does not know; a paused mint moves nothing. The other extensions of the
 * xStocks (permanent delegate, confidential transfer, default account state) do not change what a swap moves.
 */
function isSwappable(extensions: readonly Extension[] | undefined): boolean {
  for (const { extension, state } of extensions ?? []) {
    if (extension === 'transferFeeConfig') return false
    if (extension === 'transferHook' && transferHookSchema.safeParse(state).data?.programId !== null) return false
    if (extension === 'pausableConfig' && pausableSchema.safeParse(state).data?.paused !== false) return false
  }
  return true
}

type RpcConfig = { url: string; timeoutMs: number; cacheSize: number; now?: () => number }
export type MintInfo = {
  decimals: number
  /** `raw x multiplier / 10^decimals` is the amount a wallet shows; "1" when the mint is not scaled. */
  multiplier: string
}
type Saved = MintInfo & { readAt: number; scaled: boolean }

/**
 * The decimals and the UI multiplier of a mint, read from its account. An address that is not a mint is refused, and so
 * is a mint whose transfers do not move what is quoted. Decimals do not change, so answers are kept; a scaled mint is
 * read again when its answer is a minute old. The cache holds at most `cacheSize` mints, and the one used longest ago
 * goes first.
 */
export function createMintReader({ cacheSize, now = Date.now, timeoutMs, url }: RpcConfig, fetchImpl: Fetch) {
  const known = new Map<string, Saved>()

  return async function readMint(mint: string): Promise<MintInfo> {
    const saved = known.get(mint)
    if (saved !== undefined && (!saved.scaled || now() - saved.readAt < MULTIPLIER_MAX_AGE_MS)) {
      known.delete(mint)
      known.set(mint, saved)
      return { decimals: saved.decimals, multiplier: saved.multiplier }
    }
    const envelope = await rpcRequest({
      fetchImpl,
      url,
      timeoutMs,
      method: 'getAccountInfo',
      params: [mint, { encoding: 'jsonParsed' }],
      schema: accountSchema,
    })
    // A node that answers with an error is a failing node, whatever the address was.
    if (envelope.result === undefined) {
      throw new UpstreamError(
        RPC_SERVICE,
        `${RPC_SERVICE} could not read the mint: ${envelope.error?.message ?? 'no result'}`,
      )
    }
    const parsed = envelope.result.value?.data.parsed
    if (parsed?.type !== 'mint' || parsed.info.decimals === undefined) throw new SwapRefused('unknown_mint')
    if (!isSwappable(parsed.info.extensions)) throw new SwapRefused('unsupported_mint')

    const scaled = scaledUiAmountOf(parsed.info.extensions)
    const info: Saved = {
      decimals: parsed.info.decimals,
      multiplier: multiplierAt(scaled, now()),
      readAt: now(),
      scaled: scaled !== null,
    }
    known.delete(mint)
    known.set(mint, info)
    if (known.size > cacheSize) known.delete(known.keys().next().value as string)
    return { decimals: info.decimals, multiplier: info.multiplier }
  }
}

export type MintReader = ReturnType<typeof createMintReader>
