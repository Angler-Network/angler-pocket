import { describe, expect, it } from 'vitest'

import { cachedSource } from './cached-source'
import type { NewsSource } from '../angler/source'

describe('cachedSource', () => {
  it('asks the source once per symbol and limit until the entry expires, and does not cache a failure', async () => {
    let calls = 0
    let failNext = false
    let time = 0
    const source: NewsSource = {
      latest: () => {
        calls += 1
        return failNext ? Promise.reject(new Error('down')) : Promise.resolve([])
      },
    }
    const cached = cachedSource(source, 60, () => time)

    await cached.latest('SOL', 5)
    await cached.latest('SOL', 5)
    expect(calls).toBe(1)
    await cached.latest('SOL', 10)
    expect(calls).toBe(2)

    time = 61_000
    failNext = true
    await expect(cached.latest('SOL', 5)).rejects.toThrow('down')
    failNext = false
    await cached.latest('SOL', 5)
    expect(calls).toBe(4)
  })
})
