import { readFileSync } from 'node:fs'

import { SMART_WALLETS_FOLLOW_MAX, smartWalletsSchema, walletActivitySchema } from '@angler-pocket/shared'
import { describe, expect, it, vi } from 'vitest'

import { createApp } from '../../app'
import { fixturesDir } from '../../demo/schema'
import { RpcBusyError } from '../../smart-wallets/limiter'
import type { SmartWalletsDeps } from '../../wiring/smart-wallets'
import { UpstreamError } from '../../core/upstream'
import { address, testConfig } from '../../../test-support/helpers'
import { smartWalletsRoutes } from './smart-wallets'

const WALLET = address(1)
const NOW = new Date('2026-12-14T12:00:00Z')

function routes(overrides: Partial<SmartWalletsDeps> = {}) {
  const activity = vi.fn(() => Promise.resolve({ buys: [], unavailable: [], asOf: NOW.toISOString() }))
  const deps: SmartWalletsDeps = {
    trackRecord: { get: () => Promise.resolve([]) },
    activity: { activity },
    now: () => NOW,
    ...overrides,
  }
  return { app: smartWalletsRoutes(testConfig, deps), activity }
}

const query = (wallets: string, since: string) =>
  `/smart-wallets/activity?wallets=${wallets}&since=${encodeURIComponent(since)}`

describe('GET /smart-wallets/activity', () => {
  it.each([
    ['no wallets', ''],
    ['a wallet that is no address', 'nope'],
    [
      'more wallets than the limit',
      Array.from({ length: SMART_WALLETS_FOLLOW_MAX + 1 }, (_, i) => address(i)).join(','),
    ],
  ])('rejects %s', async (_name, wallets) => {
    const { app, activity } = routes()
    const response = await app.request(query(wallets, '2026-12-14T00:00:00Z'))
    expect(response.status).toBe(400)
    expect(await response.json()).toEqual({ error: 'invalid_query' })
    expect(activity).not.toHaveBeenCalled()
  })

  it('rejects a time that is no ISO time', async () => {
    expect((await routes().app.request(query(WALLET, 'yesterday'))).status).toBe(400)
  })

  it('cuts a time before the lookback to the lookback', async () => {
    const { app, activity } = routes()
    const response = await app.request(query(WALLET, '2020-01-01T00:00:00Z'))
    expect(response.status).toBe(200)
    const since = (activity.mock.calls as unknown as [string[], Date][])[0]?.[1]
    expect(since?.getTime()).toBeGreaterThan(Date.parse('2026-12-01T00:00:00Z'))
  })

  it('passes the distinct wallets and the time on', async () => {
    const { app, activity } = routes()
    const response = await app.request(query(`${WALLET},${WALLET}`, '2026-12-13T12:00:00+00:00'))
    expect(response.status).toBe(200)
    expect(activity).toHaveBeenCalledWith([WALLET], new Date('2026-12-13T12:00:00Z'))
  })

  it('answers 503 busy with a retry time when the RPC is saturated', async () => {
    const { app } = routes({ activity: { activity: () => Promise.reject(new RpcBusyError()) } })
    const response = await app.request(query(WALLET, '2026-12-14T00:00:00Z'))
    expect(response.status).toBe(503)
    expect(response.headers.get('retry-after')).toBe('5')
    expect(await response.json()).toEqual({ error: 'busy' })
  })
})

describe('GET /smart-wallets', () => {
  it('answers 502 when Movers has never answered', async () => {
    const { app } = routes({
      trackRecord: { get: () => Promise.reject(new UpstreamError('movers', 'movers responded 404', 404)) },
    })
    const response = await app.request('/smart-wallets')
    expect(response.status).toBe(502)
    expect(await response.json()).toEqual({ error: 'upstream_unavailable' })
  })
})

describe('the smart wallet routes in demo mode', () => {
  const app = createApp(testConfig)

  it('serves the recorded track records and an activity feed with no buys, at the recording time', async () => {
    smartWalletsSchema.parse(await (await app.request('/smart-wallets')).json())
    const manifest = JSON.parse(readFileSync(`${fixturesDir}manifest.json`, 'utf8')) as { recordedAt: string }
    const since = new Date(Date.parse(manifest.recordedAt) - 3_600_000).toISOString()
    const response = await app.request(query(WALLET, since))
    expect(response.status).toBe(200)
    expect(walletActivitySchema.parse(await response.json())).toEqual({
      buys: [],
      unavailable: [],
      asOf: manifest.recordedAt,
    })
  })
})
