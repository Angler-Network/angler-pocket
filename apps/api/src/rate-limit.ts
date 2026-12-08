import { getConnInfo } from '@hono/node-server/conninfo'
import type { Context, MiddlewareHandler } from 'hono'

const UNKNOWN_CLIENT = 'unknown'
const MS_PER_SECOND = 1000

type Window = { count: number; resetAt: number }

/** A fixed window counter per client. Expired windows are swept once per window, so memory follows the active clients. */
export function createRateLimiter(windowMs: number, max: number, now: () => number = Date.now) {
  const windows = new Map<string, Window>()
  let nextSweepAt = 0

  return {
    /** Counts one request; `retryAfterSeconds` is the wait until the window of a refused client ends. */
    hit(client: string): { allowed: boolean; retryAfterSeconds: number } {
      const time = now()
      if (time >= nextSweepAt) {
        for (const [key, window] of windows) if (window.resetAt <= time) windows.delete(key)
        nextSweepAt = time + windowMs
      }
      const current = windows.get(client)
      const window = current && current.resetAt > time ? current : { count: 0, resetAt: time + windowMs }
      window.count += 1
      windows.set(client, window)
      return { allowed: window.count <= max, retryAfterSeconds: Math.ceil((window.resetAt - time) / MS_PER_SECOND) }
    },
  }
}

/**
 * The client of a request: the socket address, or with `proxyHops` trusted proxies in front, the address that the
 * nearest trusted proxy appended to X-Forwarded-For. Entries to the left of it are written by the client and not trusted.
 */
export function clientOf(c: Context, proxyHops: number): string {
  if (proxyHops > 0) {
    const forwarded = (c.req.header('x-forwarded-for') ?? '').split(',').map((entry) => entry.trim())
    const address = forwarded.filter(Boolean).at(-proxyHops)
    if (address) return address
  }
  try {
    return getConnInfo(c).remote.address ?? UNKNOWN_CLIENT
  } catch {
    return UNKNOWN_CLIENT
  }
}

export function rateLimit(limiter: ReturnType<typeof createRateLimiter>, proxyHops: number): MiddlewareHandler {
  return async (c, next) => {
    const { allowed, retryAfterSeconds } = limiter.hit(clientOf(c, proxyHops))
    if (!allowed) {
      c.header('retry-after', String(retryAfterSeconds))
      return c.json({ error: 'rate_limited' }, 429)
    }
    await next()
  }
}
