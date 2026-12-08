import { describe, expect, it } from 'vitest'
import { z } from 'zod'

import { fetchJson, UpstreamError } from './upstream'

describe('fetchJson', () => {
  it('keeps the cause of a network failure', async () => {
    const cause = new Error('getaddrinfo ENOTFOUND')
    const failure = fetchJson({
      fetchImpl: () => Promise.reject(cause),
      service: 'test',
      url: new URL('https://upstream.test'),
      schema: z.unknown(),
      timeoutMs: 1000,
    })
    await expect(failure).rejects.toSatisfy((error) => error instanceof UpstreamError && error.cause === cause)
  })
})
