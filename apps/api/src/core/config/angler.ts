import { z } from 'zod'

import { optionalSecret, slice } from './slice'

export const angler = slice(
  {
    ANGLER_BASE_URL: z.httpUrl(),
    ANGLER_API_KEY: optionalSecret,
  },
  (e) => ({ angler: { baseUrl: e.ANGLER_BASE_URL, apiKey: e.ANGLER_API_KEY } }),
)
