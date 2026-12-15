import { describe, expect, it } from 'vitest'

import { address, jsonResponse } from '../../test-support/helpers'
import { createBalanceReader } from './balances'
import { LAMPORTS_PER_SOL, WSOL_MINT } from './constants'

function tokenAccount(mint: string, uiAmountString: string) {
  return { account: { data: { parsed: { info: { mint, tokenAmount: { uiAmountString } } } } } }
}

describe('balance reader', () => {
  it('reads native SOL and the accounts of both token programs', async () => {
    const [spl, token2022] = [address(1), address(2)]
    const reader = createBalanceReader({ url: 'https://rpc.test', timeoutMs: 1000 }, (_url, init) => {
      const { method, params } = JSON.parse(typeof init?.body === 'string' ? init.body : '') as {
        method: string
        params: [string, { programId?: string }]
      }
      if (method === 'getBalance') return Promise.resolve(jsonResponse({ result: { value: 2 * LAMPORTS_PER_SOL } }))
      const value = params[1].programId?.startsWith('Tokenkeg')
        ? [tokenAccount(spl, '1.5')]
        : [tokenAccount(token2022, '40')]
      return Promise.resolve(jsonResponse({ result: { value } }))
    })
    expect(await reader.read(address(9))).toEqual([
      { mint: WSOL_MINT, amount: 2 },
      { mint: spl, amount: 1.5 },
      { mint: token2022, amount: 40 },
    ])
  })

  it('fails on an RPC error', async () => {
    const reader = createBalanceReader({ url: 'https://rpc.test', timeoutMs: 1000 }, () =>
      Promise.resolve(jsonResponse({ error: { message: 'rate limited' } })),
    )
    await expect(reader.read(address(9))).rejects.toThrow(/rate limited/)
  })
})
