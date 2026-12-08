import { useEffect, useState } from 'react'

/** Epoch ms that moves forward every `intervalMs`, so ages such as "5m ago" stay current without a render per second. */
export function useNow(intervalMs: number): number {
  const [now, setNow] = useState(() => Date.now())

  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), intervalMs)
    return () => clearInterval(timer)
  }, [intervalMs])

  return now
}
