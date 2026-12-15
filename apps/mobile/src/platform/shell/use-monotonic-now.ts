import { useNow } from './use-now'

const readMonotonic = () => performance.now()

/**
 * Milliseconds on the monotonic clock of the phone, moved forward every `intervalMs`. Unlike the date, it does not jump
 * when the user or the network changes the time, so it is the clock to measure how long ago something arrived.
 */
export function useMonotonicNow(intervalMs: number): number {
  return useNow(intervalMs, readMonotonic)
}
