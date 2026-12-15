import { describe, expect, it } from 'vitest'

import { heldMintsOrNone, presentCapped } from './poll-common'

describe('presentCapped', () => {
  it('shows the newest few, oldest of them first, then one summary for the rest', async () => {
    const calls: string[] = []
    await presentCapped(
      ['d', 'c', 'b', 'a'],
      2,
      async (item) => {
        calls.push(item)
      },
      async (count) => {
        calls.push(`summary ${count}`)
      },
    )
    expect(calls).toEqual(['c', 'd', 'summary 2'])
  })

  it('has no summary when everything fits', async () => {
    const calls: string[] = []
    await presentCapped(
      ['b', 'a'],
      2,
      async (item) => {
        calls.push(item)
      },
      async () => {
        calls.push('summary')
      },
    )
    expect(calls).toEqual(['a', 'b'])
  })
})

describe('heldMintsOrNone', () => {
  it('is empty without a wallet and does not read', async () => {
    const load = () => Promise.reject(new Error('must not be called'))
    expect([...(await heldMintsOrNone(null, load))]).toEqual([])
  })

  it('is empty when the read fails', async () => {
    const load = () => Promise.reject(new Error('storage unavailable'))
    expect([...(await heldMintsOrNone('wallet', load))]).toEqual([])
  })

  it('is what the read gives', async () => {
    expect([...(await heldMintsOrNone('wallet', () => Promise.resolve(new Set(['mint']))))]).toEqual(['mint'])
  })
})
