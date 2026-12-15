import { describe, expect, it, vi } from 'vitest'

import { address, jsonResponse } from '../../test-support/helpers'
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
  return createMintMultipliers(
    { url: 'https://rpc.test', timeoutMs: 1000, ttlMs: 60_000, staleMs: 600_000, now },
    fetchImpl,
  )
}

const brokenState = {
  data: {
    parsed: {
      type: 'mint',
      info: { extensions: [{ extension: 'scaledUiAmountConfig', state: { multiplier: 'x' } }] },
    },
  },
}

describe('mint multipliers', () => {
  it('reads the scaled UI amount of a stock, and null for a mint without one or an account that is missing', async () => {
    const [stock, plain, missing] = [address(1), address(2), address(3)] as [string, string, string]
    const fetchImpl = chain((mint) => (mint === stock ? scaledMint : mint === plain ? plainMint : null))
    const found = await reader(fetchImpl).read([stock, plain, missing])
    expect(found.get(stock)).toEqual(SCALED_STATE)
    expect([plain, missing].map((mint) => found.get(mint))).toEqual([null, null])
  })

  it('does not know an account that is not a parsed mint: no guess of "1" that could be an 8 times wrong price', async () => {
    const [token, unparsed, broken, plain] = [address(4), address(5), address(6), address(7)] as [
      string,
      string,
      string,
      string,
    ]
    const accounts: Record<string, unknown> = {
      [token]: { data: { parsed: { type: 'account', info: {} } } },
      [unparsed]: { data: ['AAAA', 'base64'] },
      [broken]: brokenState,
      [plain]: plainMint,
    }
    const found = await reader(chain((mint) => accounts[mint])).read([token, unparsed, broken, plain])
    expect([...found.keys()]).toEqual([plain])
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

  describe('when the node fails', () => {
    const [known, fresh] = [address(1), address(2)] as [string, string]

    function failingAfterFirstRead() {
      let down = false
      const answer = chain(() => scaledMint)
      const fetchImpl = vi.fn((input: Parameters<typeof fetch>[0], init?: Parameters<typeof fetch>[1]) =>
        down ? Promise.resolve(jsonResponse({ error: { message: 'rate limited' } })) : answer(input, init),
      )
      return { fetchImpl, fail: () => (down = true) }
    }

    it('serves the last good multiplier of a mint, and leaves out a mint it never read', async () => {
      const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined)
      let now = 0
      const { fail, fetchImpl } = failingAfterFirstRead()
      const multipliers = reader(fetchImpl, () => now)
      await multipliers.read([known])
      fail()
      now += 61_000
      const found = await multipliers.read([known, fresh])
      expect(found.get(known)).toEqual(SCALED_STATE)
      expect(found.has(fresh)).toBe(false)
      // The stale answer is kept for the cache time: the node is not asked again for it.
      const calls = fetchImpl.mock.calls.length
      await multipliers.read([known])
      expect(fetchImpl).toHaveBeenCalledTimes(calls)
      warn.mockRestore()
    })

    it('stops serving the last good multiplier when it is older than the stale time', async () => {
      const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined)
      let now = 0
      const { fail, fetchImpl } = failingAfterFirstRead()
      const multipliers = reader(fetchImpl, () => now)
      await multipliers.read([known])
      fail()
      now += 601_000
      expect((await multipliers.read([known])).has(known)).toBe(false)
      warn.mockRestore()
    })

    it('leaves out a mint when the node answers for fewer accounts than asked', async () => {
      const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined)
      const short = vi.fn(() => Promise.resolve(jsonResponse({ result: { value: [] } })))
      expect((await reader(short).read([known])).size).toBe(0)
      warn.mockRestore()
    })
  })
})
