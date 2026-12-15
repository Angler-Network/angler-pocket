import { describe, expect, it } from 'vitest'
import { z } from 'zod'

import { jsonResponse } from '../../test-support/helpers'
import { fetchJson, invalidResponse, UpstreamError } from './upstream'

const schema = z.object({ a: z.object({ b: z.number() }) })
const url = new URL('https://upstream.test')

describe('invalidResponse', () => {
  it('names the fields that broke the schema', () => {
    const error = schema.safeParse({ a: { b: 'x' } }).error
    if (error === undefined) throw new Error('the body should not parse')
    expect(invalidResponse('svc', 'svc response', error).message).toBe('svc response failed validation: a.b')
  })
})

describe('fetchJson', () => {
  const call = (status: number, extra: { httpError?: (response: Response) => Promise<Error> } = {}) =>
    fetchJson({
      fetchImpl: () => Promise.resolve(jsonResponse({ error: 'nope' }, status)),
      service: 'svc',
      url,
      schema,
      timeoutMs: 1000,
      ...extra,
    })

  it('says only the status when no httpError is given', async () => {
    await expect(call(503)).rejects.toMatchObject({ message: 'svc responded 503', status: 503 })
  })

  it('throws what httpError builds from the response', async () => {
    const custom = new UpstreamError('svc', 'custom', 418)
    await expect(call(418, { httpError: () => Promise.resolve(custom) })).rejects.toBe(custom)
  })
})
