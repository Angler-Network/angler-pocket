import { address, type Instruction } from '@solana/kit'

export const COMPUTE_BUDGET_PROGRAM = address('ComputeBudget111111111111111111111111111111')

const SET_COMPUTE_UNIT_LIMIT = 2
const SET_COMPUTE_UNIT_PRICE = 3
const SET_LOADED_ACCOUNTS_DATA_SIZE_LIMIT = 4

/** Solana's per-transaction compute ceiling: the simulation runs at it, so a route is never cut short by its own limit. */
export const MAX_COMPUTE_UNITS = 1_400_000
// The wallet adds its own guard instructions when it signs, and they use units and load accounts of their own. These are the
// figures of Phantom's recipe for a transaction it will sign: tight limits were refused at the send.
const WALLET_MIN_COMPUTE_UNITS = 200_000
const WALLET_MIN_LOADED_BYTES = 1024 * 1024
const MAX_LOADED_BYTES = 64 * 1024 * 1024
// State moves between the simulation and the slot a swap lands in.
const COMPUTE_MARGIN = 1.15
const COMPUTE_EXTRA_UNITS = 20_000
const LOADED_MARGIN = 1.25
const LOADED_EXTRA_BYTES = 16 * 1024
const KIB = 1024
const MICRO_LAMPORTS_PER_LAMPORT = 1_000_000
const PRIORITY_PERCENTILE = 0.75
// Solana takes the fees of up to this many accounts in one getRecentPrioritizationFees call.
export const MAX_FEE_ACCOUNTS = 128

type ComputeBudgetKind =
  typeof SET_COMPUTE_UNIT_LIMIT | typeof SET_COMPUTE_UNIT_PRICE | typeof SET_LOADED_ACCOUNTS_DATA_SIZE_LIMIT

function computeBudget(kind: ComputeBudgetKind, value: number | bigint): Instruction {
  const isPrice = kind === SET_COMPUTE_UNIT_PRICE
  const data = new Uint8Array(isPrice ? 9 : 5)
  const view = new DataView(data.buffer)
  data[0] = kind
  if (isPrice) view.setBigUint64(1, BigInt(value), true)
  else view.setUint32(1, Number(value), true)
  return { programAddress: COMPUTE_BUDGET_PROGRAM, data }
}

export const setComputeUnitLimit = (units: number) => computeBudget(SET_COMPUTE_UNIT_LIMIT, units)
export const setComputeUnitPrice = (microLamports: number) => computeBudget(SET_COMPUTE_UNIT_PRICE, microLamports)
export const setLoadedAccountsDataSizeLimit = (bytes: number) =>
  computeBudget(SET_LOADED_ACCOUNTS_DATA_SIZE_LIMIT, bytes)

export function isComputeBudget(instruction: Instruction): boolean {
  return instruction.programAddress === COMPUTE_BUDGET_PROGRAM
}

/**
 * The instructions that the backend sets itself: the unit limit, the unit price and the loaded-accounts limit of the route are
 * replaced. Any other compute budget instruction of the route (the heap frame) is the route's own and stays.
 */
export function isSizedByUs(instruction: Instruction): boolean {
  const kind = instruction.data?.[0]
  return (
    isComputeBudget(instruction) &&
    (kind === SET_COMPUTE_UNIT_LIMIT || kind === SET_COMPUTE_UNIT_PRICE || kind === SET_LOADED_ACCOUNTS_DATA_SIZE_LIMIT)
  )
}

/** The unit limit that an instruction sets, or null when it is another instruction. */
export function unitLimitOf(instruction: Instruction): number | null {
  const { data } = instruction
  if (!isComputeBudget(instruction) || data?.[0] !== SET_COMPUTE_UNIT_LIMIT) return null
  return new DataView(data.buffer, data.byteOffset).getUint32(1, true)
}

/**
 * The compute unit limit for a simulated route: what it used plus 15% and 20,000, never under the figure of the route and
 * never under the 200,000 that the wallet's own instructions need, at most the ceiling. Pure.
 */
export function computeUnitLimit(routeLimit: number | null, used: number): number {
  const sized = Math.ceil(used * COMPUTE_MARGIN) + COMPUTE_EXTRA_UNITS
  return Math.min(MAX_COMPUTE_UNITS, Math.max(routeLimit ?? 0, sized, WALLET_MIN_COMPUTE_UNITS))
}

/** The loaded-accounts-data limit for a simulated route: what it loaded plus 25% and 16 KiB, at least 1 MiB, at most 64 MiB. */
export function loadedDataLimit(loadedBytes: number): number {
  const sized = Math.ceil((loadedBytes * LOADED_MARGIN) / KIB) * KIB + LOADED_EXTRA_BYTES
  return Math.min(MAX_LOADED_BYTES, Math.max(WALLET_MIN_LOADED_BYTES, sized))
}

export type PriorityBounds = {
  /** Micro-lamports per compute unit: the least a swap pays, so that it is not dropped on a busy slot. */
  minMicroLamports: number
  /** The most that the priority fee of one swap may cost, in lamports. */
  maxLamports: number
}

/**
 * The compute unit price: the 75th percentile of the recent non-zero priority fees on the accounts of the swap, at least the
 * floor, and never so high that the limit times the price costs more than `maxLamports`: the cap wins over the floor. Pure.
 */
export function priorityPrice(recentFees: readonly number[], units: number, bounds: PriorityBounds): number {
  const paid = recentFees.filter((fee) => fee > 0).sort((a, b) => a - b)
  const percentile =
    paid.length === 0 ? 0 : (paid[Math.min(paid.length - 1, Math.floor(paid.length * PRIORITY_PERCENTILE))] ?? 0)
  const cap = Math.floor((bounds.maxLamports * MICRO_LAMPORTS_PER_LAMPORT) / units)
  return Math.min(cap, Math.max(bounds.minMicroLamports, percentile))
}
