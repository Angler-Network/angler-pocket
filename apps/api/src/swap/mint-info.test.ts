import { describe, expect, it, vi } from 'vitest'

import { jsonResponse } from '../testing'
import { UpstreamError } from '../upstream'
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
  it('reads the decimals of a mint once, then from memory', async () => {
    const { fetchImpl, readMint } = reader(() => mintAccount({ decimals: 8 }))
    expect(await readMint('A')).toEqual({ decimals: 8, multiplier: '1' })
    expect(await readMint('A')).toEqual({ decimals: 8, multiplier: '1' })
    expect(fetchImpl).toHaveBeenCalledTimes(1)
  })

  it('keeps at most the cache size, dropping the mint used longest ago', async () => {
    const { fetchImpl, readMint } = reader(() => mintAccount({ decimals: 6 }))
    await readMint('A')
    await readMint('B')
    await readMint('A')
    await readMint('C')
    expect(fetchImpl).toHaveBeenCalledTimes(3)
    await readMint('A')
    expect(fetchImpl).toHaveBeenCalledTimes(3)
    await readMint('B')
    expect(fetchImpl).toHaveBeenCalledTimes(4)
  })

  it('takes the multiplier that is in force now, and reads a scaled mint again when the answer is old', async () => {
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
  })

  it('keeps the old multiplier until the new one takes effect', async () => {
    const before = reader(
      () => mintAccount({ decimals: 8, extensions: [SCALED] }),
      2,
      () => 1_796_000_000_000,
    )
    expect((await before.readMint('X')).multiplier).toBe('1.001701196801074')
  })

  it('refuses an address that is not a mint or does not exist', async () => {
    await expect(reader(() => mintAccount({}, 'account')).readMint('A')).rejects.toMatchObject({ code: 'unknown_mint' })
    await expect(reader(() => ({ result: { value: null } })).readMint('A')).rejects.toMatchObject({
      code: 'unknown_mint',
    })
  })

  it('refuses a mint whose transfers do not move the amount that was quoted', async () => {
    const refused = [
      [{ extension: 'transferFeeConfig', state: {} }],
      [{ extension: 'transferHook', state: { programId: 'Hook111111111111111111111111111111111111111' } }],
      [{ extension: 'pausableConfig', state: { paused: true } }],
    ]
    for (const extensions of refused) {
      await expect(reader(() => mintAccount({ decimals: 6, extensions })).readMint('A')).rejects.toMatchObject({
        code: 'unsupported_mint',
      })
    }
    const harmless = () =>
      mintAccount({ decimals: 6, extensions: [{ extension: 'permanentDelegate', state: {} }, NO_HOOK, NOT_PAUSED] })
    expect((await reader(harmless).readMint('A')).decimals).toBe(6)
  })

  it('treats an error of the node as an outage, not as a bad mint', async () => {
    await expect(reader(() => ({ error: { message: 'rate limited' } })).readMint('A')).rejects.toBeInstanceOf(
      UpstreamError,
    )
  })
})
