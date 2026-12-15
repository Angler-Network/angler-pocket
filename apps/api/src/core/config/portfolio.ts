import { z } from 'zod'

import { slice } from './slice'

export const portfolio = slice(
  {
    PORTFOLIO_MIN_VALUE_USD: z.coerce.number().nonnegative().default(1),
    PORTFOLIO_MIN_LIQUIDITY_USD: z.coerce.number().nonnegative().default(1000),
    PORTFOLIO_MAX_TOKENS: z.coerce.number().int().positive().default(150),
  },
  (e) => ({
    portfolio: {
      minValueUsd: e.PORTFOLIO_MIN_VALUE_USD,
      minLiquidityUsd: e.PORTFOLIO_MIN_LIQUIDITY_USD,
      maxTokens: e.PORTFOLIO_MAX_TOKENS,
    },
  }),
)
