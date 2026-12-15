import { afterEach, describe, expect, it, vi } from 'vitest'

import { retryingFetch, waitMs } from './retry'

afterEach(() => {
  vi.unstubAllGlobals()
})

function stubFetch(...responses: (Response | Error)[]) {
  const fetchMock = vi.fn(() => {
    const next = responses.shift()
    return next instanceof Error ? Promise.reject(next) : Promise.resolve(next ?? new Response('{}'))
  })
  vi.stubGlobal('fetch', fetchMock)
  return fetchMock
}

describe('waitMs', () => {
  it('follows Retry-After and otherwise backs off exponentially up to the cap', () => {
    expect(waitMs(1, '7')).toBe(7_000)
    expect(waitMs(1, null)).toBe(5_000)
    expect(waitMs(3, null)).toBe(20_000)
    expect(waitMs(20, null)).toBe(120_000)
    expect(waitMs(1, '9999')).toBe(120_000)
  })
})

describe('retryingFetch', () => {
  const url = 'https://upstream.test/x'

  it('tries again after a rate limit, a 5xx and a network error, then returns the answer', async () => {
    const fetchMock = stubFetch(
      new Response('', { status: 429, headers: { 'retry-after': '2' } }),
      new Response('', { status: 503 }),
      new TypeError('fetch failed'),
      new Response('ok'),
    )
    const pauses: number[] = []
    const response = await retryingFetch(1000, (ms) => Promise.resolve(pauses.push(ms)))(url)
    expect(await response.text()).toBe('ok')
    expect(fetchMock).toHaveBeenCalledTimes(4)
    expect(pauses).toEqual([2_000, 10_000, 20_000])
  })

  it('does not try again after a client error', async () => {
    const fetchMock = stubFetch(new Response('', { status: 401 }))
    const response = await retryingFetch(1000, () => Promise.resolve())(url)
    expect(response.status).toBe(401)
    expect(fetchMock).toHaveBeenCalledTimes(1)
  })

  it('gives up after the last attempt', async () => {
    stubFetch(...Array.from({ length: 6 }, () => new Error('down')))
    await expect(retryingFetch(1000, () => Promise.resolve())(url)).rejects.toThrow('down')
  })
})
