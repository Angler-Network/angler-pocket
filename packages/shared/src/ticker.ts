import { z } from 'zod'

// A ticker as Angler writes it: letters and digits, with a share class after a dot or a hyphen.
export const tickerSchema = z.string().regex(/^[A-Za-z0-9]{1,6}(?:[.-][A-Za-z])?$/)

/**
 * The key that a ticker is matched by. Sources write a share class with a dot (`BF.B`), a hyphen (`BF-B`) or no
 * separator (`BFB`), so the key has none of them.
 */
export function tickerKey(ticker: string): string {
  return ticker.toUpperCase().replace(/[.-]/g, '')
}
