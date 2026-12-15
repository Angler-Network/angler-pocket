import {
  type Address,
  type Instruction,
  type ReadonlyUint8Array,
  compileTransaction,
  compressTransactionMessageUsingAddressLookupTables,
  decompileTransactionMessage,
  getBase64Encoder,
  getBase64EncodedWireTransaction,
  getCompiledTransactionMessageDecoder,
  getTransactionDecoder,
  isWritableRole,
} from '@solana/kit'

import { MAX_COMPUTE_UNITS } from '../core/compute-ceiling'
import { UpstreamError } from '../core/upstream'
import type { Chain, Simulation } from './chain'
import {
  MAX_FEE_ACCOUNTS,
  type PriorityBounds,
  computeUnitLimit,
  isComputeBudget,
  isSizedByUs,
  loadedDataLimit,
  priorityPrice,
  setComputeUnitLimit,
  setComputeUnitPrice,
  setLoadedAccountsDataSizeLimit,
  unitLimitOf,
} from './limits'
import { SwapRefused } from './refused'

// A transaction on the wire is at most this many bytes (one packet).
const MAX_TRANSACTION_BYTES = 1232
const LOG_TAIL = 8

export type WalletTransaction = {
  /** The unsigned transaction with explicit limits and a priority fee, as the wallet should sign it. */
  transaction: string
  /** The slot of the simulation: the wallet sends from a node at least this far. */
  slot: number
  figures: {
    unitsConsumed: number
    computeUnitLimit: number
    loadedBytes: number
    loadedBytesLimit: number
    microLamports: number
  }
}

/** The limits and the fee that a prepared transaction carries; null for one that it does not set. For the proof script. */
export function limitsOf(base64: string) {
  const { messageBytes } = getTransactionDecoder().decode(getBase64Encoder().encode(base64))
  const compiled = getCompiledTransactionMessageDecoder().decode(messageBytes)
  if (compiled.version !== 0) throw new Error('only a version 0 transaction is read here')
  const budget = compiled.instructions
    .filter((instruction) =>
      isComputeBudget({ programAddress: compiled.staticAccounts[instruction.programAddressIndex] as Address }),
    )
    .map((instruction) => instruction.data)
  const read = (kind: number) => budget.find((data) => data?.[0] === kind)
  const view = (data: ReadonlyUint8Array | undefined) =>
    data === undefined ? null : new DataView(data.buffer, data.byteOffset)
  return {
    unitLimit: view(read(2))?.getUint32(1, true) ?? null,
    microLamports: Number(view(read(3))?.getBigUint64(1, true) ?? 0n) || null,
    loadedBytes: view(read(4))?.getUint32(1, true) ?? null,
  }
}

/**
 * The line of a failed simulation that says why: the own error line of a program when it logged one, else the runtime's.
 * Pure; it is for the log of the backend.
 */
export function simulationReason(simulation: { error: string | null; logs: readonly string[] }): string {
  const lines = simulation.logs.map((line) => line.replace(/^Program log: /, ''))
  const own = [...lines]
    .reverse()
    .find((line) => /\b\w*Error(?: Message)?: /.test(line) && !/^Program \w+ failed/.test(line))
  if (own !== undefined) return own
  const said = [...lines]
    .reverse()
    .find(
      (line) =>
        /error|insufficient|failed|exceeded|not enough|invalid/i.test(line) &&
        !/^Program \w+ (consumed|invoke|success)/.test(line),
    )
  return said ?? simulation.error ?? 'the transaction would fail'
}

function readCompiledMessage(base64: string) {
  try {
    const { messageBytes } = getTransactionDecoder().decode(getBase64Encoder().encode(base64))
    return getCompiledTransactionMessageDecoder().decode(messageBytes)
  } catch (cause) {
    throw new UpstreamError('jupiter', 'jupiter returned a transaction that cannot be read', null, { cause })
  }
}

// What a simulation says when the wallet cannot pay the fee or the rent: the runtime's error, or the system program's log.
const SHORT_OF_SOL = /InsufficientFundsForFee|InsufficientFundsForRent|insufficient lamports/i

/** A failed simulation as a refusal: a wallet short of SOL is told so; anything else is a route that would fail. */
function refusalOf(simulation: Simulation): SwapRefused {
  const reason = `${simulationReason(simulation)} | ${simulation.logs.slice(-LOG_TAIL).join(' | ')}`
  const short = SHORT_OF_SOL.test(`${simulation.error ?? ''} ${simulation.logs.join(' ')}`)
  return new SwapRefused(short ? 'insufficient_sol' : 'route_refused', undefined, reason)
}

/**
 * Makes the transaction of the route one that Phantom and Seeker sign and send: the wallet is the only fee payer and
 * signer, the transaction is simulated on our RPC first (a route that would fail is refused here, never offered), and it
 * carries explicit limits sized from that simulation and a priority fee from the recent fees on its accounts. The wallets
 * refuse to sign what they cannot simulate, what another account pays for, and what has no limits.
 */
export async function prepareWalletTransaction(
  base64: string,
  taker: string,
  chain: Chain,
  bounds: PriorityBounds,
): Promise<WalletTransaction> {
  const compiled = readCompiledMessage(base64)
  // Only a version 0 message: it is what the routes build, and what the lookup tables below are made for.
  if (compiled.version !== 0)
    throw new SwapRefused('route_refused', undefined, `the route is a ${String(compiled.version)} transaction`)
  if (compiled.header.numSignerAccounts !== 1 || compiled.staticAccounts[0] !== taker) {
    throw new SwapRefused('route_refused', undefined, 'the route has a fee payer or a signer besides the wallet')
  }

  const tables = await chain.lookupTables(
    (compiled.addressTableLookups ?? []).map((lookup) => lookup.lookupTableAddress),
  )
  const message = decompileTransactionMessage(compiled, { addressesByLookupTableAddress: tables })
  const route = message.instructions.filter((instruction) => !isSizedByUs(instruction))
  const routeLimit = message.instructions.map(unitLimitOf).find((limit) => limit !== null) ?? null

  const build = (budget: readonly Instruction[]) =>
    getBase64EncodedWireTransaction(
      compileTransaction(
        compressTransactionMessageUsingAddressLookupTables({ ...message, instructions: [...budget, ...route] }, tables),
      ),
    )

  // At the ceiling, so that the figures are what the route needs and no limit of its own cuts the simulation short.
  const simulation = await chain.simulate(build([setComputeUnitLimit(MAX_COMPUTE_UNITS)]))
  if (simulation.error !== null) throw refusalOf(simulation)

  const units = computeUnitLimit(routeLimit, simulation.unitsConsumed)
  const loadedBytesLimit = loadedDataLimit(simulation.loadedAccountsDataSize)
  const writable = new Set<Address>()
  for (const instruction of route) {
    for (const account of instruction.accounts ?? []) if (isWritableRole(account.role)) writable.add(account.address)
  }
  const fees = await chain.recentPriorityFees([...writable].slice(0, MAX_FEE_ACCOUNTS))
  const microLamports = priorityPrice(fees, units, bounds)

  const transaction = build([
    setComputeUnitPrice(microLamports),
    setLoadedAccountsDataSizeLimit(loadedBytesLimit),
    setComputeUnitLimit(units),
  ])
  if (getBase64Encoder().encode(transaction).length > MAX_TRANSACTION_BYTES) {
    throw new SwapRefused('route_refused', undefined, 'the transaction with its limits is too large')
  }
  // Once more as the wallet gets it: with the priority fee the wallet pays more, and a wallet with just enough SOL for the
  // first simulation fails at the send.
  const final = await chain.simulate(transaction)
  if (final.error !== null) throw refusalOf(final)
  return {
    transaction,
    slot: final.slot,
    figures: {
      unitsConsumed: simulation.unitsConsumed,
      computeUnitLimit: units,
      loadedBytes: simulation.loadedAccountsDataSize,
      loadedBytesLimit,
      microLamports,
    },
  }
}
