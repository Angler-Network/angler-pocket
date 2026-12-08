import type { Exchange } from './sessions'

/** XNYS and XNAS have the same sessions, so a US ticker takes the first one. */
const US_EXCHANGE: Exchange = 'XNYS'

/**
 * Exchange of an equity ticker as Angler writes it. No suffix is a US listing. A suffix after a dot is a Yahoo exchange
 * code (`AC.TO`, `LLOY.L`): that exchange has no sessions here, so the result is `null`. A US share class is written
 * with a hyphen (`BRK-B`).
 */
export function exchangeForTicker(ticker: string): Exchange | null {
  return ticker.includes('.') ? null : US_EXCHANGE
}
