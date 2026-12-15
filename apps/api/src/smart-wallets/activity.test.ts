import type { NewsItem } from '@angler-pocket/shared'
import { describe, expect, it, vi } from 'vitest'

import type { TokenSnapshot } from '../core/token-types'
import { UpstreamError } from '../core/upstream'
import { address } from '../../test-support/helpers'
import { createActivityService, type ActivityDeps } from './activity'
import { RpcBusyError } from './limiter'
import { rpcTransactionSchema, type RpcTransaction } from './parse-buys'

const WALLET = address(1)
const OTHER_WALLET = address(2)
const USDC = address(3)
const TOKEN = address(4)
const SINCE = new Date('2026-12-14T10:00:00Z')
const BUY_AT = new Date('2026-12-14T12:00:00Z')
const NOW = new Date('2026-12-14T13:00:00Z')
const seconds = (date: Date) => date.getTime() / 1000

const settings = {
  maxSignatures: 3,
  cacheSeconds: 0,
  txCacheSeconds: 600,
  newsWindowHours: 24,
  minBuyUsd: 5,
  quoteMint: USDC,
}

function usdcBuy(signature: string, wallet: string, usd: number): RpcTransaction {
  const balance = (mint: string, amount: number) => ({
    accountIndex: 2,
    mint,
    owner: wallet,
    uiTokenAmount: { amount: String(amount * 1e6), decimals: 6 },
  })
  return rpcTransactionSchema.parse({
    blockTime: seconds(BUY_AT),
    transaction: { signatures: [signature], message: { accountKeys: [wallet] } },
    meta: {
      err: null,
      fee: 5000,
      preBalances: [1e9],
      postBalances: [1e9 - 5000],
      preTokenBalances: [balance(USDC, 500)],
      postTokenBalances: [balance(USDC, 500 - usd), balance(TOKEN, 10)],
    },
  })
}

const story = (id: string, publishedAt: string): NewsItem => ({
  id,
  title: `Story ${id}`,
  summary: null,
  url: null,
  source: 'Wire',
  coins: ['TKN'],
  importance: 60,
  publishedAt,
  reaction: null,
})

function deps(overrides: Partial<ActivityDeps> = {}): ActivityDeps {
  const signatures = [{ signature: 'buy', blockTime: seconds(BUY_AT), err: null }]
  return {
    now: () => NOW,
    chain: {
      signatures: () => Promise.resolve(signatures),
      transaction: (signature) => Promise.resolve(usdcBuy(signature, WALLET, 100)),
    },
    stablecoins: { has: () => Promise.resolve(false) },
    snapshots: () => Promise.resolve(new Map([[TOKEN, { symbol: 'tkn' } as TokenSnapshot]])),
    newsAfter: () => Promise.resolve([]),
    ...overrides,
  }
}

describe('the activity of followed wallets', () => {
  it('reports a buy with its symbol and the first news after it, within the window', async () => {
    const newsAfter = vi.fn(() =>
      Promise.resolve([
        story('late', '2026-12-16T12:00:00Z'),
        story('second', '2026-12-14T15:00:00Z'),
        story('first', '2026-12-14T12:30:00Z'),
        story('before', '2026-12-14T11:00:00Z'),
      ]),
    )
    const result = await createActivityService(settings, deps({ newsAfter })).activity([WALLET], SINCE)
    expect(result).toMatchObject({ unavailable: [], asOf: NOW.toISOString() })
    expect(result.buys).toEqual([
      {
        wallet: WALLET,
        signature: 'buy',
        at: BUY_AT.toISOString(),
        mint: TOKEN,
        symbol: 'TKN',
        amountUsd: 100,
        news: { id: 'first', title: 'Story first', source: 'Wire', publishedAt: '2026-12-14T12:30:00Z' },
      },
    ])
  })

  it('leaves out a buy under the minimum, a failed transaction and a transaction before the window', async () => {
    const chain = {
      signatures: () =>
        Promise.resolve([
          { signature: 'dust', blockTime: seconds(BUY_AT), err: null },
          { signature: 'failed', blockTime: seconds(BUY_AT), err: { InstructionError: [0, 'x'] } },
          { signature: 'old', blockTime: seconds(SINCE) - 1, err: null },
        ]),
      transaction: vi.fn((signature: string) => Promise.resolve(usdcBuy(signature, WALLET, 2))),
    }
    const result = await createActivityService(settings, deps({ chain })).activity([WALLET], SINCE)
    expect(result.buys).toEqual([])
    expect(chain.transaction).toHaveBeenCalledTimes(1)
  })

  it('names a wallet that cannot be read and keeps the buys of the others', async () => {
    const chain = {
      signatures: (wallet: string) =>
        wallet === OTHER_WALLET
          ? Promise.reject(new UpstreamError('solana-rpc', 'solana-rpc is unreachable'))
          : Promise.resolve([{ signature: 'buy', blockTime: seconds(BUY_AT), err: null }]),
      transaction: (signature: string) => Promise.resolve(usdcBuy(signature, WALLET, 100)),
    }
    const result = await createActivityService(settings, deps({ chain })).activity([OTHER_WALLET, WALLET], SINCE)
    expect(result.unavailable).toEqual([OTHER_WALLET])
    expect(result.buys.map((buy) => buy.wallet)).toEqual([WALLET])
  })

  it('names a wallet with more transactions in the window than it reads, and keeps what it read', async () => {
    const full = Array.from({ length: settings.maxSignatures }, (_, i) => ({
      signature: `buy${i}`,
      blockTime: seconds(BUY_AT) - i,
      err: null,
    }))
    const chain = {
      signatures: () => Promise.resolve(full),
      transaction: (signature: string) => Promise.resolve(usdcBuy(signature, WALLET, 100)),
    }
    const result = await createActivityService(settings, deps({ chain })).activity([WALLET], SINCE)
    expect(result.unavailable).toEqual([WALLET])
    expect(result.buys).toHaveLength(settings.maxSignatures)
  })

  it('names a wallet whose transaction is missing, instead of guessing that it bought nothing', async () => {
    const chain = {
      signatures: () => Promise.resolve([{ signature: 'buy', blockTime: seconds(BUY_AT), err: null }]),
      transaction: () => Promise.resolve(null),
    }
    expect(await createActivityService(settings, deps({ chain })).activity([WALLET], SINCE)).toMatchObject({
      buys: [],
      unavailable: [WALLET],
    })
  })

  it('refuses the whole request when the RPC is saturated', async () => {
    const chain = {
      signatures: () => Promise.reject(new RpcBusyError()),
      transaction: () => Promise.resolve(null),
    }
    await expect(createActivityService(settings, deps({ chain })).activity([WALLET], SINCE)).rejects.toBeInstanceOf(
      RpcBusyError,
    )
  })
})
