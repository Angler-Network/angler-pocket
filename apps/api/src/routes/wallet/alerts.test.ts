import { alertsSchema } from '@angler-pocket/shared'
import { describe, expect, it } from 'vitest'

import { createApp } from '../../app'
import { WSOL_MINT } from '../../solana/constants'
import { address, testConfig } from '../../../test-support/helpers'

const app = createApp(testConfig)
const WALLET = address(1)
const LONG_AGO = '2020-01-01T00:00:00.000Z'

describe('GET /alerts in demo mode', () => {
  it('serves fixture alerts, each with the mint, symbol and price move', async () => {
    const response = await app.request(`/alerts?wallet=${WALLET}&since=${LONG_AGO}`)
    expect(response.status).toBe(200)
    const { items } = alertsSchema.parse(await response.json())
    expect(items.length).toBeGreaterThan(0)
    expect(items.find((alert) => alert.mint === WSOL_MINT)?.symbol).toBe('SOL')
  })

  it('answers no alerts when nothing is newer than `since`', async () => {
    const future = new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString()
    const response = await app.request(`/alerts?wallet=${WALLET}&since=${future}`)
    expect(alertsSchema.parse(await response.json()).items).toEqual([])
  })

  // The README names these two codes: a missing or bad wallet is invalid_wallet, a missing or bad since is invalid_query.
  it.each([
    ['no query at all', '/alerts', 'invalid_wallet'],
    ['no wallet', `/alerts?since=${LONG_AGO}`, 'invalid_wallet'],
    ['a bad wallet', `/alerts?wallet=nope&since=${LONG_AGO}`, 'invalid_wallet'],
    ['no since', `/alerts?wallet=${WALLET}`, 'invalid_query'],
    ['a bad since', `/alerts?wallet=${WALLET}&since=yesterday`, 'invalid_query'],
  ])('answers 400 %s with %s', async (_name, path, error) => {
    const response = await app.request(path)
    expect(response.status).toBe(400)
    expect(await response.json()).toEqual({ error })
  })
})
