import { describe, expect, it } from 'vitest'

import { jsonResponse, requestUrl } from '../../test-support/helpers'
import type { Fetch } from '../core/upstream'
import { createTrackRecord } from './movers-track-record'

const settings = { moversBaseUrl: 'https://movers.test', ttlSeconds: 300, maxWallets: 300, pageSize: 100 }
const page = (wallets: unknown[], nextOffset: number | null) => ({ wallets, nextOffset, total: 2, minRateNotes: 3 })
const wallet = {
  wallet: '11111111111111111111111111111111',
  n: 4,
  k: 3,
  rate: 0.75,
  likelyMarketMaker: false,
  lastNoteAt: '2026-12-13T10:00:00Z',
  notes: [],
}

describe('the track record of smart wallets', () => {
  it('reads the Movers endpoint, keeps it for the TTL and serves the last copy when a refresh fails', async () => {
    let now = 0
    let answer: () => Response = () => jsonResponse(page([wallet], null))
    const urls: string[] = []
    const fetchImpl: Fetch = (input) => {
      urls.push(requestUrl(input).href)
      return Promise.resolve(answer())
    }
    const record = createTrackRecord(settings, 1000, fetchImpl, () => now)

    expect(await record.get()).toEqual([wallet])
    expect(urls).toEqual(['https://movers.test/api/wallets/track-record?includeMarketMakers=true&limit=100&offset=0'])
    await record.get()
    expect(urls).toHaveLength(1)

    now += 301_000
    answer = () => jsonResponse({ error: 'down' }, 503)
    expect(await record.get()).toEqual([wallet])
    expect(urls).toHaveLength(2)
  })

  it('fails when there is nothing to serve, and when the answer does not match the schema', async () => {
    const down = createTrackRecord(settings, 1000, () => Promise.resolve(jsonResponse({}, 404)))
    await expect(down.get()).rejects.toThrow(/movers responded 404/)
    const wrong = createTrackRecord(settings, 1000, () => Promise.resolve(jsonResponse(page([{ wallet: 'x' }], null))))
    await expect(wrong.get()).rejects.toThrow(/failed validation/)
  })

  it('follows the next offset of the pages and stops at the most wallets', async () => {
    const second = { ...wallet, wallet: 'So11111111111111111111111111111111111111112' }
    const urls: string[] = []
    const fetchImpl: Fetch = (input) => {
      const url = requestUrl(input)
      urls.push(url.search)
      return Promise.resolve(
        jsonResponse(url.searchParams.get('offset') === '0' ? page([wallet], 1) : page([second], null)),
      )
    }
    const all = createTrackRecord(settings, 1000, fetchImpl)
    expect(await all.get()).toEqual([wallet, second])
    expect(urls).toHaveLength(2)

    const capped = createTrackRecord({ ...settings, maxWallets: 1 }, 1000, fetchImpl)
    expect(await capped.get()).toEqual([wallet])
  })
})
