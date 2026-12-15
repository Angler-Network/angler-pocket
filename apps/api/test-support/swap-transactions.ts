import {
  type Address,
  type Instruction,
  AccountRole,
  address,
  appendTransactionMessageInstructions,
  compileTransaction,
  compressTransactionMessageUsingAddressLookupTables,
  createTransactionMessage,
  decompileTransactionMessage,
  getBase64EncodedWireTransaction,
  getBase64Encoder,
  getCompiledTransactionMessageDecoder,
  getTransactionDecoder,
  pipe,
  setTransactionMessageFeePayer,
  setTransactionMessageLifetimeUsingBlockhash,
} from '@solana/kit'

import type { Chain, Simulation } from '../src/swap/chain'
import {
  COMPUTE_BUDGET_PROGRAM,
  isComputeBudget,
  isSizedByUs,
  setComputeUnitLimit,
  setComputeUnitPrice,
  setLoadedAccountsDataSizeLimit,
  unitLimitOf,
} from '../src/swap/limits'

export { setComputeUnitLimit, setComputeUnitPrice, setLoadedAccountsDataSizeLimit }

export const TAKER = address('Gh9ZwEmdLJ8DscKNTkTqPbNwLNNBjuSzaG9Vp2KGtKJr')
const OTHER_SIGNER = address('4vscYwjrwhRTJnFqJgqZRQguz6wA4mhBcc4DeoLamA4n')
const PROGRAM = address('JUP6LkbZbjS1jKKwapdHNy74zcZ3tLUZoi5QNyVTaV4')
const POOL = address('EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v')
const VAULT = address('So11111111111111111111111111111111111111112')
const BLOCKHASH = '4vJ9JU1bJJE96FWSJKvHsmmFADCg4gpZQff4P3bkLKi5'

/** ComputeBudget RequestHeapFrame: the route's own request, which the backend leaves as it is. */
export const requestHeapFrame: Instruction = {
  programAddress: COMPUTE_BUDGET_PROGRAM,
  data: new Uint8Array([1, 0, 0, 1, 0]),
}

/** An instruction of a route: the wallet signs, the pool is written, the vault is read. */
const swapInstructionOf = (taker: Address): Instruction => ({
  programAddress: PROGRAM,
  accounts: [
    { address: taker, role: AccountRole.WRITABLE_SIGNER },
    { address: POOL, role: AccountRole.WRITABLE },
    { address: VAULT, role: AccountRole.READONLY },
  ],
  data: new Uint8Array([1, 2, 3]),
})
export const swapInstruction = swapInstructionOf(TAKER)

type OrderTransactionOptions = {
  /** The wallet that pays and signs; the wallet of the tests by default. */
  taker?: Address
  /** The compute budget instructions that the route sets itself, before its own instruction. */
  budget?: Instruction[]
  /** Bytes of padding in the instruction of the route, to make the transaction large. */
  padding?: number
  /** A second account that must sign. */
  secondSigner?: boolean
  /** Addresses of a lookup table that the route uses, as a table of this address. */
  table?: { key: Address; addresses: Address[] }
}

/** The base64 of an unsigned v0 transaction as Jupiter's order returns it: the wallet pays, the route has its own limit. */
export function orderTransaction(options: OrderTransactionOptions = {}): string {
  const taker = options.taker ?? TAKER
  const route = swapInstructionOf(taker)
  const instructions: Instruction[] = [
    ...(options.budget ?? []),
    options.padding === undefined ? route : { ...route, data: new Uint8Array(options.padding) },
  ]
  if (options.secondSigner === true) {
    instructions.push({
      programAddress: PROGRAM,
      accounts: [{ address: OTHER_SIGNER, role: AccountRole.READONLY_SIGNER }],
    })
  }
  let message = pipe(
    createTransactionMessage({ version: 0 }),
    (draft) => setTransactionMessageFeePayer(taker, draft),
    (draft) =>
      setTransactionMessageLifetimeUsingBlockhash({ blockhash: BLOCKHASH as never, lastValidBlockHeight: 0n }, draft),
    (draft) => appendTransactionMessageInstructions(instructions, draft),
  )
  if (options.table !== undefined) {
    message = compressTransactionMessageUsingAddressLookupTables(message, {
      [options.table.key]: options.table.addresses,
    })
  }
  return getBase64EncodedWireTransaction(compileTransaction(message))
}

type FakeChainOptions = {
  /** What a simulation answers; a function gets the number of the call (0 for the first). */
  simulation?: Partial<Simulation> | ((call: number) => Partial<Simulation>)
  fees?: number[]
  lookupTables?: Chain['lookupTables']
}

/** A chain that answers from the given figures; the transactions it was asked to simulate are kept. */
export function fakeChain({ fees, lookupTables, simulation }: FakeChainOptions = {}) {
  const asked: string[] = []
  const chain: Chain = {
    simulate: (transaction) => {
      asked.push(transaction)
      return Promise.resolve({
        error: null,
        logs: [],
        unitsConsumed: 400_000,
        loadedAccountsDataSize: 300_000,
        slot: 99,
        ...(typeof simulation === 'function' ? simulation(asked.length - 1) : simulation),
      })
    },
    recentPriorityFees: () => Promise.resolve(fees ?? [0, 30_000, 50_000, 90_000]),
    lookupTables: lookupTables ?? (() => Promise.resolve({})),
  }
  return { chain, asked }
}

/** What a transaction asks the runtime for, and the instructions of the route that are left. */
export function readTransaction(base64: string, tables: Record<Address, Address[]> = {}) {
  const { messageBytes } = getTransactionDecoder().decode(getBase64Encoder().encode(base64))
  const compiled = getCompiledTransactionMessageDecoder().decode(messageBytes)
  const message = decompileTransactionMessage(compiled, { addressesByLookupTableAddress: tables })
  const budget = message.instructions.filter(isComputeBudget)
  return {
    feePayer: message.feePayer.address,
    signers: compiled.header.numSignerAccounts,
    unitLimit:
      (message.instructions as readonly Instruction[]).map(unitLimitOf).find((limit) => limit !== null) ?? null,
    budgetKinds: budget.map((instruction) => instruction.data?.[0]),
    price: budget.find((instruction) => instruction.data?.[0] === 3)?.data,
    loadedBytes: budget.find((instruction) => instruction.data?.[0] === 4)?.data,
    // Accounts from a lookup table carry where they were found; here only who they are and how they are used.
    route: message.instructions
      .filter((instruction) => !isSizedByUs(instruction))
      .map(({ accounts, data, programAddress }) => ({
        programAddress,
        accounts: accounts?.map(({ address: key, role }) => ({ address: key, role })),
        data,
      })),
  }
}
