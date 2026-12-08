import { type Address, address, getAddressEncoder } from '@solana/kit'
import { describe, expect, it } from 'vitest'

import { jsonResponse } from '../testing'
import { createChain } from './chain'

const KEY = address('AddressLookupTab1e1111111111111111111111111')
const A = address('EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v')
const B = address('So11111111111111111111111111111111111111112')

/** A lookup table account: the 56 bytes of its header, then its addresses. */
function tableAccount(addresses: Address[]): string {
  const encoder = getAddressEncoder()
  const bytes = new Uint8Array(56 + addresses.length * 32)
  addresses.forEach((entry, index) => {
    bytes.set(encoder.encode(entry), 56 + index * 32)
  })
  return Buffer.from(bytes).toString('base64')
}

const chainAnswering = (answer: () => Response) =>
  createChain('https://rpc.test', 1000, () => Promise.resolve(answer()))

describe('chain', () => {
  it('reads the addresses of a lookup table, and refuses a table that does not exist', async () => {
    const found = chainAnswering(() =>
      jsonResponse({ result: { value: [{ data: [tableAccount([A, B]), 'base64'] }] } }),
    )
    expect(await found.lookupTables([KEY])).toEqual({ [KEY]: [A, B] })

    const missing = chainAnswering(() => jsonResponse({ result: { value: [null] } }))
    await expect(missing.lookupTables([KEY])).rejects.toMatchObject({ name: 'UpstreamError' })
  })

  it('reads a simulation, with the figures the limits are sized from', async () => {
    const chain = chainAnswering(() =>
      jsonResponse({
        result: {
          context: { slot: 7 },
          value: {
            err: { InstructionError: [0, 'Custom'] },
            logs: ['Program log: x'],
            unitsConsumed: 55,
            loadedAccountsDataSize: 66,
          },
        },
      }),
    )
    expect(await chain.simulate('AQID')).toEqual({
      error: '{"InstructionError":[0,"Custom"]}',
      logs: ['Program log: x'],
      unitsConsumed: 55,
      loadedAccountsDataSize: 66,
      slot: 7,
    })
  })

  it('goes on without priority fees when the node cannot give them', async () => {
    const chain = chainAnswering(() => jsonResponse({ error: { message: 'too busy' } }))
    expect(await chain.recentPriorityFees([A])).toEqual([])
  })
})
