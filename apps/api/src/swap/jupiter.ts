import { z } from 'zod'

import { createRateLimiter } from '../core/rate-limit'
import { UpstreamError, type Fetch } from '../core/upstream'
import { SwapRefused } from './refused'

const SERVICE = 'jupiter'
const API_KEY_HEADER = 'x-api-key'
const BAD_REQUEST = 400
const CALL_WINDOW_MS = 60_000

// The Swap API names a missing route only in the text of a 400, with no code. These are the texts it sent for a pair
// without a route, and for an amount that is more than the pools can fill (checked on 9 December 2026: 1,000,000 USDC for
// NVDAx); any other 400 is a request this backend should not have made.
const NO_ROUTE_ERRORS: ReadonlySet<string> = new Set(['No routes found', 'Failed to get quotes'])

const errorBodySchema = z.object({ error: z.string() })

// The routers that the order may use. JupiterZ is excluded: its market maker pays the fee and signs after the wallet, and
// the wallets refuse a transaction with another fee payer or signer.
const EXCLUDED_ROUTERS = 'jupiterz'

const orderSchema = z.looseObject({
  router: z.string(),
  inputMint: z.string(),
  outputMint: z.string(),
  inAmount: z.string().regex(/^\d+$/),
  outAmount: z.string().regex(/^\d+$/),
  otherAmountThreshold: z.string().regex(/^\d+$/),
  slippageBps: z.number().int(),
  priceImpactPct: z.string().refine((value) => Number.isFinite(Number(value))),
  routePlan: z.array(z.looseObject({ swapInfo: z.looseObject({ label: z.string().optional() }) })),
  // The unsigned transaction; empty when the router quoted a price but could not build it (then `errorCode` says why).
  transaction: z.string().nullish(),
  errorCode: z.number().int().optional(),
  errorMessage: z.string().optional(),
})
export type JupiterOrder = z.infer<typeof orderSchema>

export type JupiterConfig = {
  baseUrl: string
  apiKey: string | undefined
  timeoutMs: number
  /** Calls to Jupiter allowed for the whole backend in a minute, below the quota of the plan of the key. */
  maxCallsPerMinute: number
}

export type OrderParams = { inputMint: string; outputMint: string; amount: bigint; slippageBps: number; taker: string }

/** The order endpoint of the Jupiter Swap API v2. It works without a key at a low rate; a key raises it. */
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
    /** The quote and the unsigned transaction of a swap for the wallet `taker`, from the routers that leave the wallet as the only signer. */
    getOrder({ amount, inputMint, outputMint, slippageBps, taker }: OrderParams): Promise<JupiterOrder> {
      const url = endpoint('/order')
      url.search = new URLSearchParams({
        inputMint,
        outputMint,
        amount: amount.toString(),
        slippageBps: String(slippageBps),
        taker,
        excludeRouters: EXCLUDED_ROUTERS,
      }).toString()
      return request(url, { headers }, orderSchema)
    },
  }
}

export type JupiterClient = ReturnType<typeof createJupiterClient>
