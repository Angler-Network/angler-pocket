import { z } from 'zod'

import { fetchJson, type Fetch } from '../upstream'

const SERVICE = 'jupiter'
const API_KEY_HEADER = 'x-api-key'

// The quote goes back to Jupiter as it came, with the fields this code does not read, so the schema keeps them.
const quoteSchema = z.looseObject({
  inputMint: z.string(),
  outputMint: z.string(),
  inAmount: z.string().regex(/^\d+$/),
  outAmount: z.string().regex(/^\d+$/),
  otherAmountThreshold: z.string().regex(/^\d+$/),
  slippageBps: z.number().int(),
  priceImpactPct: z.string().refine((value) => Number.isFinite(Number(value))),
  contextSlot: z.number().int(),
  routePlan: z.array(z.looseObject({ swapInfo: z.looseObject({ label: z.string().optional() }) })),
})
export type JupiterQuote = z.infer<typeof quoteSchema>

const swapSchema = z.object({ swapTransaction: z.base64() })

export type JupiterConfig = { baseUrl: string; apiKey: string | undefined; timeoutMs: number }

export type QuoteParams = { inputMint: string; outputMint: string; amount: bigint; slippageBps: number }

/** The quote and swap endpoints of the Jupiter Swap API v2. It works without a key at a low rate; a key raises it. */
export function createJupiterClient({ baseUrl, apiKey, timeoutMs }: JupiterConfig, fetchImpl: Fetch) {
  const headers: Record<string, string> = apiKey === undefined ? {} : { [API_KEY_HEADER]: apiKey }
  const endpoint = (path: string) => new URL(`${baseUrl.replace(/\/+$/, '')}${path}`)

  return {
    getQuote({ inputMint, outputMint, amount, slippageBps }: QuoteParams): Promise<JupiterQuote> {
      const url = endpoint('/quote')
      url.search = new URLSearchParams({
        inputMint,
        outputMint,
        amount: amount.toString(),
        slippageBps: String(slippageBps),
      }).toString()
      return fetchJson({ fetchImpl, service: SERVICE, url, init: { headers }, schema: quoteSchema, timeoutMs })
    },

    /** The base64 of the unsigned transaction that swaps as the quote says, for the wallet `taker`. */
    async buildSwap(quoteResponse: JupiterQuote, taker: string): Promise<string> {
      const { swapTransaction } = await fetchJson({
        fetchImpl,
        service: SERVICE,
        url: endpoint('/swap'),
        init: {
          method: 'POST',
          headers: { ...headers, 'content-type': 'application/json' },
          body: JSON.stringify({ quoteResponse, taker }),
        },
        schema: swapSchema,
        timeoutMs,
      })
      return swapTransaction
    },
  }
}

export type JupiterClient = ReturnType<typeof createJupiterClient>
