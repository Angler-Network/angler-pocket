import { beforeEach, describe, expect, it, vi } from 'vitest'
import { z } from 'zod'

const storage = vi.hoisted(() => ({ value: null as string | null, failReads: false }))

vi.mock('@react-native-async-storage/async-storage', () => ({
  default: {
    getItem: async () => {
      await Promise.resolve()
      if (storage.failReads) throw new Error('storage unavailable')
      return storage.value
    },
  },
}))

const { createSerialQueue, readJson } = await import('./json-store')

describe('readJson', () => {
  beforeEach(() => {
    storage.value = null
    storage.failReads = false
  })

  const schema = z.array(z.string())

  it.each([
    ['nothing saved', null],
    ['text that is not JSON', '{'],
    ['JSON of the wrong shape', '{"a":1}'],
  ])('falls back on %s', async (_name, saved) => {
    storage.value = saved
    expect(await readJson('key', schema, ['none'])).toEqual(['none'])
  })

  it('reads a valid value', async () => {
    storage.value = '["a","b"]'
    expect(await readJson('key', schema, [])).toEqual(['a', 'b'])
  })

  it('rejects when storage cannot be read', async () => {
    storage.failReads = true
    await expect(readJson('key', schema, [])).rejects.toThrow('storage unavailable')
  })
})

describe('createSerialQueue', () => {
  it('runs a task only after the one before it is done, and goes on after a failure', async () => {
    const enqueue = createSerialQueue()
    const order: string[] = []
    const slow = enqueue(async () => {
      await new Promise((resolve) => setTimeout(resolve, 10))
      order.push('slow')
      throw new Error('boom')
    })
    const fast = enqueue(async () => {
      order.push('fast')
      return 'ok'
    })
    await expect(slow).rejects.toThrow('boom')
    expect(await fast).toBe('ok')
    expect(order).toEqual(['slow', 'fast'])
  })
})
