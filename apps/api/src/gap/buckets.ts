/**
 * The bucket of a time before the open. `edges` are the hours where a bucket ends: edges 2, 8 and 24 give the buckets
 * (0 to 2 h], (2 to 8 h], (8 to 24 h] and (24 h and more). Null at or after the open: there is nothing to estimate.
 */
export function bucketIndex(hoursToOpen: number, edges: readonly number[]): number | null {
  if (!(hoursToOpen > 0)) return null
  const index = edges.findIndex((edge) => hoursToOpen <= edge)
  return index === -1 ? edges.length : index
}

/** "up to 2 h", "2 to 8 h", "48 h and more": the name of a bucket, for the table and the card. */
export function bucketLabel(index: number, edges: readonly number[]): string {
  const from = edges[index - 1]
  const to = edges[index]
  if (from === undefined) return `up to ${to ?? 0} h`
  if (to === undefined) return `${from} h and more`
  return `${from} to ${to} h`
}
