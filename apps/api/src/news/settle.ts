/**
 * Results of independent upstream calls: a failed one becomes null and is logged, so one failing token does not drop
 * the others. When every call failed there is nothing to serve, so the first error is thrown.
 */
export async function settleAll<T>(calls: Promise<T>[], what: string): Promise<(T | null)[]> {
  const results = await Promise.allSettled(calls)
  const failures = results.filter((result) => result.status === 'rejected')
  if (failures.length > 0 && failures.length === results.length) throw failures[0]?.reason
  for (const failure of failures) {
    const reason: unknown = failure.reason
    console.warn(`${what} failed: ${reason instanceof Error ? reason.message : 'unknown error'}`)
  }
  return results.map((result) => (result.status === 'fulfilled' ? result.value : null))
}
