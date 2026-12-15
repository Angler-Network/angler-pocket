import { describe, expect, it, vi } from 'vitest'

import { jsonResponse } from '../../test-support/helpers'
import { UpstreamError } from '../core/upstream'
import { createMintReader } from './mint-info'

const mintAccount = (info: object, type = 'mint') => ({
  result: { value: { data: { parsed: { type, info } } } },
})

// The extensions of a real xStock mint, as the node returns them (8 December 2026).
const SCALED = {
  extension: 'scaledUiAmountConfig',
  state: {
    multiplier: '1.001701196801074',
    newMultiplier: '1.0028200945446666',
    newMultiplierEffectiveTimestamp: 1_796_175_000,
  },
}
const NO_HOOK = { extension: 'transferHook', state: { programId: null } }
const NOT_PAUSED = { extension: 'pausableConfig', state: { paused: false } }

function reader(answer: () => unknown, cacheSize = 2, now = () => 1_796_700_000_000) {
  const fetchImpl = vi.fn(() => Promise.resolve(jsonResponse(answer())))
  return {
    readMint: createMintReader({ url: 'https://rpc.test', timeoutMs: 1000, cacheSize, now }, fetchImpl),
    fetchImpl,
  }
}

describe('mint reader', () => {
  it('takes the multiplier in force now, and reads a scaled mint again when the answer is a minute old', async () => {
    let now = 1_796_700_000_000
    const { fetchImpl, readMint } = reader(
      () => mintAccount({ decimals: 8, extensions: [SCALED, NO_HOOK, NOT_PAUSED] }),
      2,
      () => now,
    )
    expect((await readMint('X')).multiplier).toBe('1.0028200945446666')
    await readMint('X')
    expect(fetchImpl).toHaveBeenCalledTimes(1)
    now += 61_000
    await readMint('X')
    expect(fetchImpl).toHaveBeenCalledTimes(2)

    // Before the new multiplier takes effect, the old one is the amount a wallet shows.
    const before = reader(
      () => mintAccount({ decimals: 8, extensions: [SCALED] }),
      2,
      () => 1_796_000_000_000,
    )
    expect((await before.readMint('X')).multiplier).toBe('1.001701196801074')
  })

  // A swap of these would move another amount than the one that was quoted, or none at all.
  it.each([
    ['an account that is not a mint', () => mintAccount({}, 'account'), 'unknown_mint'],
    ['an address with no account', () => ({ result: { value: null } }), 'unknown_mint'],
    [
      'a transfer fee',
      () => mintAccount({ decimals: 6, extensions: [{ extension: 'transferFeeConfig', state: {} }] }),
      'unsupported_mint',
    ],
    [
      'a transfer hook with a program',
      () =>
        mintAccount({
          decimals: 6,
          extensions: [
            { extension: 'transferHook', state: { programId: 'Hook111111111111111111111111111111111111111' } },
          ],
        }),
      'unsupported_mint',
    ],
    [
      'a paused mint',
      () => mintAccount({ decimals: 6, extensions: [{ extension: 'pausableConfig', state: { paused: true } }] }),
      'unsupported_mint',
    ],
  ])('refuses %s', async (_name, answer, code) => {
    await expect(reader(answer).readMint('A')).rejects.toMatchObject({ code })
  })

  it('allows the other extensions of the xStocks, and treats an error of the node as an outage', async () => {
    const xstock = () =>
      mintAccount({ decimals: 8, extensions: [{ extension: 'permanentDelegate', state: {} }, NO_HOOK, NOT_PAUSED] })
    expect((await reader(xstock).readMint('A')).decimals).toBe(8)
    await expect(reader(() => ({ error: { message: 'rate limited' } })).readMint('A')).rejects.toBeInstanceOf(
      UpstreamError,
    )
  })

  it('keeps at most the cache size, dropping the mint used longest ago', async () => {
    const { fetchImpl, readMint } = reader(() => mintAccount({ decimals: 6 }))
    for (const mint of ['A', 'B', 'A', 'C']) await readMint(mint)
    expect(fetchImpl).toHaveBeenCalledTimes(3)
    await readMint('A')
    expect(fetchImpl).toHaveBeenCalledTimes(3)
    await readMint('B')
    expect(fetchImpl).toHaveBeenCalledTimes(4)
  })
})
