import { describe, expect, it, vi } from 'vitest'

import { createApiClient } from './api-client'

const WALLET = '11111111111111111111111111111111'
const OTHER = 'So11111111111111111111111111111111111111112'

function clientReplying(reply: unknown) {
  const fetchImpl = vi.fn<(url: string, init?: RequestInit) => Promise<Response>>(() =>
    Promise.resolve(Response.json(reply)),
  )
  return { client: createApiClient({ baseUrl: 'http://api.test', timeoutMs: 1000, fetchImpl }), fetchImpl }
}

describe('api client getSmartWallets', () => {
  const wallet = { wallet: WALLET, n: 4, k: 3, rate: 0.75, likelyMarketMaker: false, lastNoteAt: null, notes: [] }

  it.each([
    ['a good list', [wallet], true],
    ['a wallet that is no address', [{ ...wallet, wallet: 'nope' }], false],
    ['a negative count', [{ ...wallet, n: -1 }], false],
  ])('parses %s', async (_name, reply, ok) => {
    const { client, fetchImpl } = clientReplying(reply)
    expect((await client.getSmartWallets()).ok).toBe(ok)
    expect(fetchImpl.mock.calls[0]?.[0]).toBe('http://api.test/smart-wallets')
  })
})

describe('api client getWalletActivity', () => {
  const body = {
    buys: [
      {
        wallet: WALLET,
        signature: 'sig1',
        at: '2026-12-13T10:00:00.000Z',
        mint: OTHER,
        symbol: null,
        amountUsd: null,
        news: null,
      },
    ],
    unavailable: [OTHER],
    asOf: '2026-12-13T10:30:00.000Z',
  }

  it('asks for the wallets and the time, and keeps unknown amounts as null', async () => {
    const { client, fetchImpl } = clientReplying(body)
    const result = await client.getWalletActivity([WALLET, OTHER], new Date('2026-12-13T09:00:00.000Z'))
    expect(result).toEqual({ ok: true, data: body })
    expect(fetchImpl.mock.calls[0]?.[0]).toBe(
      `http://api.test/smart-wallets/activity?wallets=${WALLET},${OTHER}&since=2026-12-13T09%3A00%3A00.000Z`,
    )
  })

  it('refuses a body that breaks the contract', async () => {
    const { client } = clientReplying({ ...body, asOf: 'now' })
    expect((await client.getWalletActivity([WALLET], new Date())).ok).toBe(false)
  })
})
