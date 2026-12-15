import type { OhlcvCandle } from '@angler-pocket/shared'

/** The items in consecutive groups of at most `size`. */
export function chunk<T>(items: readonly T[], size: number): T[][] {
  const chunks: T[][] = []
  for (let i = 0; i < items.length; i += size) chunks.push(items.slice(i, i + size))
  return chunks
}

// Candles are read a few at a time: each read can be several Coingecko requests.
const MAX_PARALLEL_CANDLES = 4

/**
 * Reads the candles of each mint, a few at a time. A read that fails is counted and logged, and the mint has no candles.
 * `label` names the feature in the log.
 */
export async function readCandles(
  label: string,
  mints: readonly string[],
  read: (mint: string) => Promise<OhlcvCandle[] | null>,
): Promise<{ candles: Map<string, OhlcvCandle[] | null>; failed: number }> {
  const candles = new Map<string, OhlcvCandle[] | null>()
  let failed = 0
  for (let i = 0; i < mints.length; i += MAX_PARALLEL_CANDLES) {
    await Promise.all(
      mints.slice(i, i + MAX_PARALLEL_CANDLES).map(async (mint) => {
        try {
          candles.set(mint, await read(mint))
        } catch (error) {
          failed += 1
          candles.set(mint, null)
          console.warn(`${label}: no candles for ${mint}: ${error instanceof Error ? error.message : 'unknown error'}`)
        }
      }),
    )
  }
  return { candles, failed }
}
