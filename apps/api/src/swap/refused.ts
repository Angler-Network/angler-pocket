import type { SwapQuote } from '@angler-pocket/shared'

export type SwapRefusal =
  | 'invalid_swap'
  | 'unknown_mint'
  | 'unsupported_mint'
  | 'no_route'
  | 'price_impact_too_high'
  | 'insufficient_funds'
  | 'insufficient_sol'
  | 'route_refused'
  | 'busy'

/** A swap that cannot be built because of the request, the market or the load, not because a service is down. */
export class SwapRefused extends Error {
  constructor(
    readonly code: SwapRefusal,
    /** For `busy`: seconds until a call is free again. */
    readonly retryAfterSeconds?: number,
    /** Why, for the log of the backend; it is not sent to the app. */
    readonly reason?: string,
    /** For `insufficient_funds`: the quote of the router, which the app shows next to the refusal. */
    readonly quote?: SwapQuote,
  ) {
    super(`swap refused: ${code}${reason === undefined ? '' : ` (${reason})`}`)
    this.name = 'SwapRefused'
  }
}
