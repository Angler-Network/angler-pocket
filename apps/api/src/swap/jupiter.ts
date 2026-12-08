import { z } from 'zod'

import { createRateLimiter } from '../rate-limit'
import { UpstreamError, type Fetch } from '../upstream'
import { SwapRefused } from './refused'

const SERVICE = 'jupiter'
const API_KEY_HEADER = 'x-api-key'
const BAD_REQUEST = 400
const CALL_WINDOW_MS = 60_000

// The Swap API names a missing route only in the text of a 400, with no code. These are the texts it sent for a pair
// without a route (checked on 8 December 2026); any other 400 is a request this backend should not have made.
const NO_ROUTE_ERRORS: ReadonlySet<string> = new Set(['No routes found'])

const errorBodySchema = z.object({ error: z.string() })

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

export type JupiterConfig = {
  baseUrl: string
  apiKey: string | undefined
  timeoutMs: number
  /** Calls to Jupiter allowed for the whole backend in a minute, below the quota of the plan of the key. */
  maxCallsPerMinute: number
}

export type QuoteParams = { inputMint: string; outputMint: string; amount: bigint; slippageBps: number }

/** The quote and swap endpoints of the Jupiter Swap API v2. It works without a key at a low rate; a key raises it. */
export function createJupiterClient(
  { apiKey, baseUrl, maxCallsPerMinute, timeoutMs }: JupiterConfig,
  fetchImpl: Fetch,
) {
  const headers: Record<string, string> = apiKey === undefined ? {} : { [API_KEY_HEADER]: apiKey }
  const endpoint = (path: string) => new URL(`${baseUrl.replace(/\/+$/, '')}${path}`)
  // One counter for every client: the quota of Jupiter is for the backend, not for one phone.
  const calls = createRateLimiter(CALL_WINDOW_MS, maxCallsPerMinute, 1)

  async function request<T>(url: URL, init: RequestInit, schema: z.ZodType<T>): Promise<T> {
    const turn = calls.hit(SERVICE)
    if (!turn.allowed) throw new SwapRefused('busy', turn.retryAfterSeconds)

    let response: Response
    try {
      response = await fetchImpl(url, { ...init, signal: AbortSignal.timeout(timeoutMs) })
    } catch (cause) {
      throw new UpstreamError(SERVICE, `${SERVICE} is unreachable`, null, { cause })
    }
    const body: unknown = await response.json().catch(() => null)
    if (!response.ok) {
      const reason = errorBodySchema.safeParse(body)
      if (response.status === BAD_REQUEST && reason.success && NO_ROUTE_ERRORS.has(reason.data.error)) {
        throw new SwapRefused('no_route')
      }
      throw new UpstreamError(
        SERVICE,
        `${SERVICE} responded ${response.status}${reason.success ? `: ${reason.data.error}` : ''}`,
        response.status,
      )
    }
    const parsed = schema.safeParse(body)
    if (!parsed.success) {
      const fields = parsed.error.issues.map((issue) => issue.path.join('.')).join(', ')
      throw new UpstreamError(SERVICE, `${SERVICE} response failed validation: ${fields}`)
    }
    return parsed.data
  }

  return {
    getQuote({ amount, inputMint, outputMint, slippageBps }: QuoteParams): Promise<JupiterQuote> {
      const url = endpoint('/quote')
      url.search = new URLSearchParams({
        inputMint,
        outputMint,
        amount: amount.toString(),
        slippageBps: String(slippageBps),
      }).toString()
      return request(url, { headers }, quoteSchema)
    },

    /** The base64 of the unsigned transaction that swaps as the quote says, for the wallet `taker`. */
    async buildSwap(quoteResponse: JupiterQuote, taker: string): Promise<string> {
      const { swapTransaction } = await request(
        endpoint('/swap'),
        {
          method: 'POST',
          headers: { ...headers, 'content-type': 'application/json' },
          body: JSON.stringify({ quoteResponse, taker }),
        },
        swapSchema,
      )
      return swapTransaction
    },
  }
}

export type JupiterClient = ReturnType<typeof createJupiterClient>
