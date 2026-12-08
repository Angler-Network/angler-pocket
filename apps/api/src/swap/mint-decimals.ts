import { z } from 'zod'

import { fetchJson, UpstreamError, type Fetch } from '../upstream'
import { SwapRefused } from './refused'

const SERVICE = 'solana-rpc'

const envelopeSchema = z.object({
  result: z.object({ value: z.object({ decimals: z.number().int().min(0).max(30) }) }).optional(),
  error: z.object({ message: z.string() }).optional(),
})

/** The decimals of a mint, from its supply. They never change, so each answer is kept for the life of the process. */
export function createMintDecimals(rpc: { url: string; timeoutMs: number }, fetchImpl: Fetch) {
  const known = new Map<string, number>()

  return async function decimalsOf(mint: string): Promise<number> {
    const cached = known.get(mint)
    if (cached !== undefined) return cached
    const envelope = await fetchJson({
      fetchImpl,
      service: SERVICE,
      url: new URL(rpc.url),
      init: {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ jsonrpc: '2.0', id: 1, method: 'getTokenSupply', params: [mint] }),
      },
      schema: envelopeSchema,
      timeoutMs: rpc.timeoutMs,
    })
    // The node answers with an error for an address that is not a mint; that is the request, not an outage.
    if (envelope.result === undefined) {
      if (envelope.error !== undefined) throw new SwapRefused('unknown_mint')
      throw new UpstreamError(SERVICE, `${SERVICE} answered without a result`)
    }
    known.set(mint, envelope.result.value.decimals)
    return envelope.result.value.decimals
  }
}

export type MintDecimals = ReturnType<typeof createMintDecimals>
