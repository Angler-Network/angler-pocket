import { useEffect, useState } from 'react'

const readDate = () => Date.now()

/**
 * Epoch ms that moves forward every `intervalMs`, so ages such as "5m ago" stay current without a render per second.
 * `read` is the clock; it must be a stable function.
 */
export function useNow(intervalMs: number, read: () => number = readDate): number {
  const [now, setNow] = useState(read)

  useEffect(() => {
    const timer = setInterval(() => setNow(read()), intervalMs)
    return () => clearInterval(timer)
  }, [intervalMs, read])

  return now
}
