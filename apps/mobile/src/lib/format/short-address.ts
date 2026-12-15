const HEAD = 6
const TAIL = 4
const ELLIPSIS = '…'

/** A Solana address, mint or signature cut to its first 6 and last 4 characters: "78cqwR…SaK4". A short value stays whole. */
export function shortAddress(value: string): string {
  if (value.length <= HEAD + TAIL + ELLIPSIS.length) return value
  return `${value.slice(0, HEAD)}${ELLIPSIS}${value.slice(-TAIL)}`
}
