import { describe, expect, it } from 'vitest'

import { jsonResponse } from '../../test-support/helpers'
import type { Fetch } from '../core/upstream'
import { createWalletChain } from './chain'

const settings = { url: 'https://rpc.test', timeoutMs: 1000, concurrency: 2, maxPending: 10 }

function recordingFetch(result: unknown) {
  const bodies: { method: string; params: unknown[] }[] = []
  const fetchImpl: Fetch = (_input, init) => {
    bodies.push(JSON.parse(typeof init?.body === 'string' ? init.body : '{}') as (typeof bodies)[number])
    return Promise.resolve(jsonResponse({ jsonrpc: '2.0', id: 1, result }))
  }
  return { fetchImpl, bodies }
}

describe('the chain reads of the activity feed', () => {
  it('asks for the newest signatures of a wallet', async () => {
    const { fetchImpl, bodies } = recordingFetch([{ signature: 'sig', slot: 1, err: null, blockTime: 1_765_000_000 }])
    const signatures = await createWalletChain(settings, fetchImpl).signatures('wallet', 20)
    expect(signatures).toEqual([{ signature: 'sig', err: null, blockTime: 1_765_000_000 }])
    expect(bodies).toEqual([
      { jsonrpc: '2.0', id: 1, method: 'getSignaturesForAddress', params: ['wallet', { limit: 20 }] },
    ])
  })

  it('asks for a transaction as parsed JSON, versioned ones included, and takes null as not found', async () => {
    const { fetchImpl, bodies } = recordingFetch(null)
    expect(await createWalletChain(settings, fetchImpl).transaction('sig')).toBeNull()
    expect(bodies[0]).toMatchObject({
      method: 'getTransaction',
      params: ['sig', { encoding: 'jsonParsed', maxSupportedTransactionVersion: 0 }],
    })
  })

  it('refuses an answer that does not have the shape of a transaction', async () => {
    const { fetchImpl } = recordingFetch({ blockTime: 1 })
    await expect(createWalletChain(settings, fetchImpl).transaction('sig')).rejects.toThrow(/failed validation/)
  })
})
