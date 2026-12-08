import { describe, expect, it, vi } from 'vitest'

import { address, jsonResponse } from '../testing'
import { UpstreamError } from '../upstream'
import { createMintMultipliers } from './mint-multipliers'

const SCALED_STATE = { multiplier: '1', newMultiplier: '8', newMultiplierEffectiveTimestamp: 1_795_000_000 }
const scaledMint = {
  data: {
    parsed: {
      type: 'mint',
      info: { decimals: 8, extensions: [{ extension: 'scaledUiAmountConfig', state: SCALED_STATE }] },
    },
  },
}
const plainMint = { data: { parsed: { type: 'mint', info: { decimals: 6 } } } }

function chain(accounts: (mint: string) => unknown) {
  return vi.fn((_input: Parameters<typeof fetch>[0], init?: Parameters<typeof fetch>[1]) => {
    const { method, params } = JSON.parse(typeof init?.body === 'string' ? init.body : '{}') as {
      method: string
      params: [string[]]
    }
    expect(method).toBe('getMultipleAccounts')
    return Promise.resolve(jsonResponse({ result: { value: params[0].map(accounts) } }))
  })
}

function reader(fetchImpl: ReturnType<typeof chain>, now = () => 0) {
  return createMintMultipliers({ url: 'https://rpc.test', timeoutMs: 1000, ttlMs: 60_000, now }, fetchImpl)
}

describe('mint multipliers', () => {
  it('reads the scaled UI amount of a stock and null for a mint without one, an account that is missing or one that is no mint', async () => {
    const [stock, plain, missing, token] = [address(1), address(2), address(3), address(4)] as [
      string,
      string,
      string,
      string,
    ]
    const fetchImpl = chain((mint) =>
      mint === stock
        ? scaledMint
        : mint === plain
          ? plainMint
          : mint === token
            ? { data: { parsed: { type: 'account', info: {} } } }
            : null,
    )
    const found = await reader(fetchImpl).read([stock, plain, missing, token])
    expect(found.get(stock)).toEqual(SCALED_STATE)
    expect([plain, missing, token].map((mint) => found.get(mint))).toEqual([null, null, null])
  })

  it('asks for at most 100 accounts at a time, and once for repeats inside the cache time', async () => {
    const mints = Array.from({ length: 205 }, (_, i) => address(i + 1))
    let now = 0
    const fetchImpl = chain(() => plainMint)
    const multipliers = reader(fetchImpl, () => now)
    await multipliers.read(mints)
    expect(fetchImpl).toHaveBeenCalledTimes(3)
    await multipliers.read([...mints, ...mints])
    expect(fetchImpl).toHaveBeenCalledTimes(3)
    now += 61_000
    await multipliers.read(mints.slice(0, 1))
    expect(fetchImpl).toHaveBeenCalledTimes(4)
  })

  it('fails when the node does not answer for every mint: a price without its multiplier may be off by a split', async () => {
    const answer = vi.fn(() => Promise.resolve(jsonResponse({ error: { message: 'rate limited' } })))
    await expect(reader(answer as never).read([address(1)])).rejects.toBeInstanceOf(UpstreamError)
  })

  it('fails on a scaled UI amount that breaks the schema', async () => {
    const broken = {
      data: {
        parsed: {
          type: 'mint',
          info: { extensions: [{ extension: 'scaledUiAmountConfig', state: { multiplier: 'x' } }] },
        },
      },
    }
    await expect(reader(chain(() => broken)).read([address(1)])).rejects.toBeInstanceOf(UpstreamError)
  })
})
