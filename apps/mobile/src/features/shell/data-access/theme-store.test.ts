import { beforeEach, describe, expect, it, vi } from 'vitest'

const storage = vi.hoisted(() => ({ value: null as string | null, failReads: false }))

// The config module reads the environment of the build, and the aliases of the app are not set up for tests.
vi.mock('@/config', () => ({ themePreference: { storageKey: 'test.theme', initial: 'dark' } }))
vi.mock('@react-native-async-storage/async-storage', () => ({
  default: {
    getItem: async () => {
      await Promise.resolve()
      if (storage.failReads) throw new Error('storage unavailable')
      return storage.value
    },
    setItem: async () => undefined,
  },
}))

const { readTheme } = await import('./theme-store')

describe('readTheme', () => {
  beforeEach(() => {
    storage.value = null
    storage.failReads = false
  })

  it.each([
    ['nothing saved: dark, whatever the phone is set to', null, 'dark'],
    ['an unknown value: dark', 'sepia', 'dark'],
    ['light chosen in Settings', 'light', 'light'],
    ['system chosen in Settings', 'system', 'system'],
  ])('%s', async (_name, saved, expected) => {
    storage.value = saved
    expect(await readTheme()).toBe(expected)
  })

  it('is dark when storage cannot be read', async () => {
    storage.failReads = true
    expect(await readTheme()).toBe('dark')
  })
})
