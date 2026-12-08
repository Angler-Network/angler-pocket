import { alertsSchema } from '@angler-pocket/shared'
import { describe, expect, it } from 'vitest'

import { createApp } from '../app'
import { WSOL_MINT } from '../solana/constants'
import { address, testConfig } from '../testing'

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

  it('rejects a missing or malformed wallet or since', async () => {
    expect((await app.request(`/alerts?since=${LONG_AGO}`)).status).toBe(400)
    const badWallet = await app.request(`/alerts?wallet=nope&since=${LONG_AGO}`)
    expect(badWallet.status).toBe(400)
    expect(await badWallet.json()).toEqual({ error: 'invalid_wallet' })
    expect((await app.request(`/alerts?wallet=${WALLET}`)).status).toBe(400)
    expect((await app.request(`/alerts?wallet=${WALLET}&since=yesterday`)).status).toBe(400)
  })
})
