import { AsyncLocalStorage } from 'node:async_hooks'
import { MS_PER_SECOND } from '../core/time'

// A Solana address (or a comma separated list of them) inside a path; the route and the endpoint are counted without it.
const ADDRESS_SEGMENT = /\/[1-9A-HJ-NP-Za-km-z]{32,44}(?:,[1-9A-HJ-NP-Za-km-z]{32,44})*/g
// The id of a real world asset inside a path: `/rwas/nvidia/tickers` is counted as `/rwas/:id/tickers`.
const RWA_ID_SEGMENT = /^\/rwas\/[^/]+\//
const NO_ORIGIN = 'other'

/** A path with its addresses replaced, so `/tokens/<mint>/news` and `/tokens/<other>/news` are one route. */
function normalizePath(path: string): string {
  return path.replace(RWA_ID_SEGMENT, '/rwas/:id/').replace(ADDRESS_SEGMENT, '/:address')
}

const origin = new AsyncLocalStorage<string>()

/** Runs `run` so that every Coingecko call made by it, however deep and however late, is counted for `name`. */
export function withOrigin<T>(name: string, run: () => T): T {
  return origin.run(name, run)
}

function addTo(counts: Map<string, number>, key: string) {
  counts.set(key, (counts.get(key) ?? 0) + 1)
}

export function createCallCounter() {
  let byOrigin = new Map<string, number>()
  let byEndpoint = new Map<string, number>()
  let total = 0

  return {
    record(path: string): void {
      total += 1
      addTo(byOrigin, origin.getStore() ?? NO_ORIGIN)
      addTo(byEndpoint, normalizePath(path))
    },
    /** What was counted since the last call, and a clean start. */
    take() {
      const taken = { total, byOrigin, byEndpoint }
      total = 0
      byOrigin = new Map()
      byEndpoint = new Map()
      return taken
    },
  }
}

type CallCounter = ReturnType<typeof createCallCounter>

/** The counter of this process: every Coingecko request is recorded here. */
export const coingeckoCalls = createCallCounter()

function list(counts: ReadonlyMap<string, number>): string {
  return [...counts]
    .sort((a, b) => b[1] - a[1])
    .map(([key, count]) => `${key}=${count}`)
    .join(' ')
}

/** One line for each period in which there was a call; an idle process logs nothing. Returns the function that stops it. */
export function startUsageLog(
  counter: CallCounter,
  seconds: number,
  log: (line: string) => void = console.log,
): () => void {
  if (seconds <= 0) return () => undefined
  const timer = setInterval(() => {
    const { total, byOrigin, byEndpoint } = counter.take()
    if (total > 0)
      log(`coingecko calls in ${seconds}s: ${total} | by origin: ${list(byOrigin)} | by endpoint: ${list(byEndpoint)}`)
  }, seconds * MS_PER_SECOND)
  timer.unref()
  return () => {
    clearInterval(timer)
  }
}
