import { describe, expect, it } from 'vitest'

import { createLimiter, RpcBusyError } from './limiter'

describe('the RPC limiter', () => {
  it('runs a few calls at once and refuses the ones past the pending limit', async () => {
    const limited = createLimiter(2, 3)
    let running = 0
    let peak = 0
    const releases: (() => void)[] = []
    const call = () =>
      limited(async () => {
        running += 1
        peak = Math.max(peak, running)
        await new Promise<void>((resolve) => releases.push(resolve))
        running -= 1
      })

    const calls = [call(), call(), call()]
    await expect(call()).rejects.toBeInstanceOf(RpcBusyError)
    while (releases.length > 0 || running > 0) {
      releases.shift()?.()
      await new Promise((resolve) => setImmediate(resolve))
    }
    await Promise.all(calls)
    expect(peak).toBe(2)
    await expect(limited(() => Promise.resolve('free again'))).resolves.toBe('free again')
  })
})
