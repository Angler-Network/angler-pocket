import { describe, expect, it, vi } from 'vitest'

import { warmUp } from './warm-up'

describe('warmUp', () => {
  it('asks each path once, in order, and keeps going after a failure', async () => {
    vi.spyOn(console, 'log').mockImplementation(() => undefined)
    vi.spyOn(console, 'warn').mockImplementation(() => undefined)
    const asked: string[] = []
    const app = {
      request: (path: string) => {
        asked.push(path)
        if (path === '/a') throw new Error('down')
        return new Response('{}')
      },
    }
    await expect(warmUp(app, ['/a', '/b'])).resolves.toBeUndefined()
    expect(asked).toEqual(['/a', '/b'])
  })
})
