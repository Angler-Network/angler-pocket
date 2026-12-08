import { beforeEach, describe, expect, it, vi } from 'vitest'

const storage = vi.hoisted(() => ({ value: null as string | null, failReads: false }))

// The config module reads the environment of the build, and the aliases of the app are not set up for tests.
vi.mock('@/config', () => ({ following: { storageKey: 'test.following' } }))
vi.mock('@/features/after-hours/util/followed-tickers', async () => import('../util/followed-tickers'))
vi.mock('@react-native-async-storage/async-storage', () => ({
  default: {
    getItem: async () => {
      await Promise.resolve()
      if (storage.failReads) throw new Error('storage unavailable')
      return storage.value
    },
    setItem: async (_key: string, value: string) => {
      await Promise.resolve()
      storage.value = value
    },
  },
}))

const { loadFollowedTickers, toggleFollowedTicker } = await import('./following-store')

describe('followed tickers in storage', () => {
  beforeEach(() => {
    storage.value = null
    storage.failReads = false
  })

  it('keeps both tickers when two toggles start at once', async () => {
    await Promise.all([toggleFollowedTicker('NVDA'), toggleFollowedTicker('AAPL')])
    expect(await loadFollowedTickers()).toEqual(['NVDA', 'AAPL'])
  })

  it('reads as no tickers when storage throws or holds something else', async () => {
    storage.failReads = true
    expect(await loadFollowedTickers()).toEqual([])
    storage.failReads = false
    storage.value = '{"NVDA":true}'
    expect(await loadFollowedTickers()).toEqual([])
  })
})
