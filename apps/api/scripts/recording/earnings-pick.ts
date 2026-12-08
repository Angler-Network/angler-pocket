export type EarningsCandidate = {
  ticker: string
  /** When the SEC accepted the release, in ms. */
  acceptedAt: number
  /** The open that ends the event, in ms. */
  nextOpen: number
}

export type EarningsMoment<C extends EarningsCandidate> = {
  chosen: C
  /** The time the demo replays. */
  asOf: Date
  /** The event is under way at the time of the recording, not only at a time after its release. */
  underWay: boolean
  /** The candidates under way at `asOf` whose token has a price and a move, the chosen one first. */
  events: C[]
}

/**
 * Which release the demo shows, and at what time. The best is an event under way at the time of the recording (released
 * since the last close, not yet ended), replayed at that time, with a price and a move: it reads like the rest of the demo.
 * When no company reported since the close, the newest release of the last days is replayed `offsetMs` after it. `moveAt` is the
 * move of the token since a candidate's release at a time: null when it has no price there, 0 when it did not move. When no
 * token moved, the newest release whose token has a price is taken, flat; with no price at all it fails, naming the releases.
 */
export async function pickEarningsMoment<C extends EarningsCandidate>(
  candidates: readonly C[],
  now: number,
  offsetMs: number,
  moveAt: (candidate: C, at: Date) => Promise<number | null>,
): Promise<EarningsMoment<C>> {
  const newestFirst = [...candidates].sort((a, b) => b.acceptedAt - a.acceptedAt)
  const underWayAt = (at: Date) =>
    newestFirst.filter((candidate) => candidate.acceptedAt <= at.getTime() && at.getTime() < candidate.nextOpen)
  // One read per candidate and time: each is a live call, and the same pairs come up again when the others are collected.
  const reads = new Map<string, Promise<number | null>>()
  const tried: string[] = []
  const moveOf = (candidate: C, at: Date) => {
    const key = `${candidate.ticker}@${at.getTime()}`
    const read = reads.get(key) ?? moveAt(candidate, at)
    reads.set(key, read)
    return read
  }
  const moved = async (candidate: C, at: Date) => {
    const move = await moveOf(candidate, at)
    if (move === null || move === 0) {
      tried.push(
        `${candidate.ticker} ${new Date(candidate.acceptedAt).toISOString()} at ${at.toISOString()} (${move === null ? 'no price' : 'flat'})`,
      )
    }
    return move !== null && move !== 0
  }

  const atNow = new Date(now)
  for (const candidate of underWayAt(atNow)) {
    if (await moved(candidate, atNow)) return momentOf(candidate, atNow, true)
  }
  for (const candidate of newestFirst) {
    const at = new Date(Math.min(candidate.acceptedAt + offsetMs, now))
    if (await moved(candidate, at)) return momentOf(candidate, at, false)
  }
  // Last resort: a release whose token has a price but did not move. It is a real event with a price, not a good demo.
  for (const candidate of newestFirst) {
    const at = new Date(Math.min(candidate.acceptedAt + offsetMs, now))
    if ((await moveOf(candidate, at)) !== null)
      return { chosen: candidate, asOf: at, underWay: false, events: [candidate] }
  }
  throw new Error(`no recent earnings release has a token with a price: ${tried.join(', ')}`)

  async function momentOf(chosen: C, asOf: Date, underWay: boolean): Promise<EarningsMoment<C>> {
    const others: C[] = []
    for (const other of underWayAt(asOf)) if (other !== chosen && (await moved(other, asOf))) others.push(other)
    return { chosen, asOf, underWay, events: [chosen, ...others] }
  }
}
