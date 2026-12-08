export type SwapRefusal = 'invalid_swap' | 'unknown_mint' | 'no_route' | 'price_impact_too_high'

/** A swap that cannot be built because of the request or the market, not because a service is down. */
export class SwapRefused extends Error {
  constructor(readonly code: SwapRefusal) {
    super(`swap refused: ${code}`)
    this.name = 'SwapRefused'
  }
}
