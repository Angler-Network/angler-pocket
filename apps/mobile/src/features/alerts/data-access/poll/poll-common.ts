import type { AfterHoursFeed } from '@angler-pocket/shared'

import type { ApiResult } from '@/platform/api/api-client'

/** How one background poll ended: nothing to do, a request or read failed, or all done. */
export type PollOutcome = 'skipped' | 'failed' | 'done'

/** What the alerts poll and the earnings poll both read to know the stocks of the user and their news. */
export type AfterHoursReads = {
  fetchFeed: () => Promise<ApiResult<AfterHoursFeed>>
  /** The followed tickers; rejects when storage cannot be read, so the poll does not move on without them. */
  loadFollowed: () => Promise<readonly string[]>
  /** The mints the wallet holds; rejects when they cannot be read. */
  loadHeldMints: (wallet: string) => Promise<ReadonlySet<string>>
}

/** The mints the wallet holds, or none without a wallet or when they cannot be read: the held tokens only add to the rest. */
export function heldMintsOrNone(
  wallet: string | null,
  loadHeldMints: (wallet: string) => Promise<ReadonlySet<string>>,
): Promise<ReadonlySet<string>> {
  return wallet === null ? Promise.resolve(new Set<string>()) : loadHeldMints(wallet).catch(() => new Set<string>())
}

/**
 * Shows the newest `max` of `newestFirst`, oldest of those first so the newest ends on top of the notification list, and
 * one summary for the rest.
 */
export async function presentCapped<T>(
  newestFirst: readonly T[],
  max: number,
  show: (item: T) => Promise<void>,
  presentSummary: (count: number) => Promise<void>,
): Promise<void> {
  const shown = newestFirst.slice(0, max)
  for (const item of [...shown].reverse()) await show(item)
  if (newestFirst.length > shown.length) await presentSummary(newestFirst.length - shown.length)
}
