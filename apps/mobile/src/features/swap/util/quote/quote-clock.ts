const MS_PER_SECOND = 1000

/**
 * Whole seconds a quote is still good for. `arrivedAtMs` and `nowMs` come from the same monotonic clock of the phone, so
 * a wrong date or time zone on the phone cannot keep a stale quote alive.
 */
export function quoteSecondsLeft(ttlSeconds: number, arrivedAtMs: number, nowMs: number): number {
  return Math.max(0, Math.ceil(ttlSeconds - (nowMs - arrivedAtMs) / MS_PER_SECOND))
}
