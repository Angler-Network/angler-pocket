import { type Address, address, getAddressDecoder, getBase64Encoder } from '@solana/kit'
import { z } from 'zod'

import { RPC_SERVICE, rpcEnvelopeSchema, rpcRequest } from '../solana/rpc'
import { UpstreamError, type Fetch } from '../core/upstream'

// An address lookup table account: a header of this many bytes, then 32 bytes for each address it holds.
const LOOKUP_TABLE_HEADER_BYTES = 56
const ADDRESS_BYTES = 32

const simulationSchema = rpcEnvelopeSchema.extend({
  result: z
    .object({
      context: z.object({ slot: z.number() }),
      value: z.object({
        err: z.unknown(),
        logs: z.array(z.string()).nullable(),
        unitsConsumed: z.number().optional(),
        loadedAccountsDataSize: z.number().optional(),
      }),
    })
    .optional(),
})
const feesSchema = rpcEnvelopeSchema.extend({
  result: z.array(z.object({ prioritizationFee: z.number() })).optional(),
})
const accountsSchema = rpcEnvelopeSchema.extend({
  result: z
    .object({ value: z.array(z.object({ data: z.tuple([z.string(), z.literal('base64')]) }).nullable()) })
    .optional(),
})

export type Simulation = {
  /** The error of the program or the runtime as JSON text, null when the transaction would land. */
  error: string | null
  logs: string[]
  unitsConsumed: number
  loadedAccountsDataSize: number
  /** The slot the simulation ran at. */
  slot: number
}

/** What the swap needs from the chain: three reads, so that a test can stand in for them. */
export type Chain = {
  /** Simulates an unsigned transaction: no signature check, the blockhash replaced. */
  simulate(transaction: string): Promise<Simulation>
  /** The recent priority fees (micro-lamports per unit) paid on these accounts; none when the node cannot say. */
  recentPriorityFees(accounts: readonly string[]): Promise<number[]>
  lookupTables(addresses: readonly Address[]): Promise<Record<Address, Address[]>>
}

function tableAddresses(base64: string): Address[] {
  const bytes = getBase64Encoder().encode(base64)
  const decoder = getAddressDecoder()
  const addresses: Address[] = []
  for (let at = LOOKUP_TABLE_HEADER_BYTES; at + ADDRESS_BYTES <= bytes.length; at += ADDRESS_BYTES) {
    addresses.push(decoder.decode(bytes.slice(at, at + ADDRESS_BYTES)))
  }
  return addresses
}

/** The chain reads on the RPC of the backend. A failed call is an outage of the RPC, not a reason to blame the swap. */
export function createChain(url: string, timeoutMs: number, fetchImpl: Fetch): Chain {
  const call = { fetchImpl, url, timeoutMs }
  const failed = (what: string, message: string | undefined) =>
    new UpstreamError(RPC_SERVICE, `${RPC_SERVICE} could not ${what}: ${message ?? 'no result'}`)

  return {
    async simulate(transaction) {
      const { result, error } = await rpcRequest({
        ...call,
        method: 'simulateTransaction',
        params: [
          transaction,
          { encoding: 'base64', sigVerify: false, replaceRecentBlockhash: true, commitment: 'confirmed' },
        ],
        schema: simulationSchema,
      })
      if (result === undefined) throw failed('simulate the swap', error?.message)
      const { err, logs, loadedAccountsDataSize, unitsConsumed } = result.value
      const hasError = err !== null && err !== undefined
      // The limits are sized from these figures: a node that leaves them out must not get limits sized from zero.
      if (!hasError && (unitsConsumed === undefined || loadedAccountsDataSize === undefined)) {
        throw failed('simulate the swap', 'the answer has no figures of units or loaded data')
      }
      return {
        error: hasError ? JSON.stringify(err) : null,
        logs: logs ?? [],
        unitsConsumed: unitsConsumed ?? 0,
        loadedAccountsDataSize: loadedAccountsDataSize ?? 0,
        slot: result.context.slot,
      }
    },

    async recentPriorityFees(accounts) {
      try {
        const { result } = await rpcRequest({
          ...call,
          method: 'getRecentPrioritizationFees',
          params: [accounts],
          schema: feesSchema,
        })
        return (result ?? []).map((entry) => entry.prioritizationFee)
      } catch {
        // Without them the swap pays the floor: a worse chance of landing, not a reason to refuse it.
        return []
      }
    },

    async lookupTables(addresses) {
      if (addresses.length === 0) return {}
      const { result, error } = await rpcRequest({
        ...call,
        method: 'getMultipleAccounts',
        params: [addresses, { encoding: 'base64' }],
        schema: accountsSchema,
      })
      if (result === undefined) throw failed('read the lookup tables', error?.message)
      const tables: Record<Address, Address[]> = {}
      addresses.forEach((key, index) => {
        const account = result.value[index]
        if (account === null || account === undefined) throw failed('read the lookup tables', `${key} does not exist`)
        tables[address(key)] = tableAddresses(account.data[0])
      })
      return tables
    },
  }
}
