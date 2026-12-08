import { type Address, type ReadonlyUint8Array, address } from '@solana/kit'
import { describe, expect, it } from 'vitest'

import { fakeChain, orderTransaction, readTransaction, swapInstruction, TAKER } from './testing'
import { prepareWalletTransaction, simulationReason } from './wallet-transaction'

const BOUNDS = { minMicroLamports: 20_000, maxLamports: 500_000 }
function view(data: ReadonlyUint8Array | undefined): DataView {
  if (data === undefined) throw new Error('the transaction has no such instruction')
  return new DataView(data.buffer, data.byteOffset)
}
const price = (data: ReadonlyUint8Array | undefined) => Number(view(data).getBigUint64(1, true))
const bytes = (data: ReadonlyUint8Array | undefined) => view(data).getUint32(1, true)

describe('prepareWalletTransaction', () => {
  it('gives the wallet one transaction it can simulate: its own limits and fee first, the route after, the wallet the only signer', async () => {
    const { chain, asked } = fakeChain({ simulation: { loadedAccountsDataSize: 2_000_000 } })
    const result = await prepareWalletTransaction(orderTransaction({ routeLimit: 100_000 }), TAKER, chain, BOUNDS)

    const final = readTransaction(result.transaction)
    // Price, loaded data and unit limit, as Phantom's recipe asks; the limit of the route is replaced, not repeated.
    expect(final.budgetKinds).toEqual([3, 4, 2])
    expect(final.unitLimit).toBe(480_000)
    expect(bytes(final.loadedBytes)).toBe(2_516_992)
    expect(price(final.price)).toBe(90_000)
    expect(final.route).toEqual([swapInstruction])
    expect(final.feePayer).toBe(TAKER)
    expect(final.signers).toBe(1)
    expect(result.slot).toBe(99)

    // The simulation ran at the ceiling, with no limit of the route in the way and no fee.
    expect(readTransaction(asked.at(0) ?? '').unitLimit).toBe(1_400_000)
  })

  it('keeps what a lookup table gave the route: the same accounts after the limits are added', async () => {
    const key: Address = address('AddressLookupTab1e1111111111111111111111111')
    const table = { key, addresses: (swapInstruction.accounts ?? []).slice(1).map((account) => account.address) }
    const { chain } = fakeChain({ lookupTables: () => Promise.resolve({ [key]: table.addresses }) })
    const result = await prepareWalletTransaction(orderTransaction({ table }), TAKER, chain, BOUNDS)
    expect(readTransaction(result.transaction, { [key]: table.addresses }).route).toEqual([swapInstruction])
  })

  // A route that would fail on chain, or that someone else pays for or signs, is never offered to the wallet.
  it.each([
    [
      'the simulation fails',
      orderTransaction(),
      {
        simulation: {
          error: '{"InstructionError":[0,"Custom"]}',
          logs: ['Program log: Error Message: Slippage exceeded.'],
        },
      },
      /Slippage exceeded/,
    ],
    ['a second account must sign', orderTransaction({ secondSigner: true }), {}, /besides the wallet/],
  ])('refuses the route when %s', async (_name, transaction, chainOptions, reason) => {
    const { chain } = fakeChain(chainOptions)
    await expect(prepareWalletTransaction(transaction, TAKER, chain, BOUNDS)).rejects.toMatchObject({
      code: 'route_refused',
      reason: expect.stringMatching(reason) as string,
    })
  })

  it('refuses a transaction of another wallet', async () => {
    const { chain } = fakeChain()
    const other = address('4vscYwjrwhRTJnFqJgqZRQguz6wA4mhBcc4DeoLamA4n')
    await expect(prepareWalletTransaction(orderTransaction(), other, chain, BOUNDS)).rejects.toMatchObject({
      code: 'route_refused',
    })
  })
})

describe('simulationReason', () => {
  it('says what the program said, else what the runtime said', () => {
    expect(
      simulationReason({
        error: 'x',
        logs: ['Program log: Error Message: Slippage exceeded.', 'Program J failed: custom program error: 0x1771'],
      }),
    ).toBe('Error Message: Slippage exceeded.')
    expect(simulationReason({ error: '"InsufficientFundsForFee"', logs: [] })).toBe('"InsufficientFundsForFee"')
  })
})
