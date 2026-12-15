import { getConnInfo } from '@hono/node-server/conninfo'
import type { Context, MiddlewareHandler } from 'hono'
import { isIP } from 'node:net'

import type { Config } from './config'
import { MS_PER_SECOND } from './time'

const HEALTH_PATH = '/health'
const RPC_PATH = '/rpc'
const SWAP_PATH = '/swap'
const IPV6_GROUPS = 8
// A subscriber of an ISP gets a /64 or more, and can use every address in it.
const IPV6_PREFIX_GROUPS = 4
const IPV4_MAPPED = /^::ffff:(\d+\.\d+\.\d+\.\d+)$/i

type Window = { count: number; resetAt: number }

/**
 * A fixed window counter per client, in memory. A new window is always inserted last, so the map is ordered by the end
 * of the window: expired windows are at the front, and when `maxClients` is reached the window that ends first is dropped.
 */
export function createRateLimiter(windowMs: number, max: number, maxClients: number, now: () => number = Date.now) {
  const windows = new Map<string, Window>()

  return {
    /** Counts one request; `retryAfterSeconds` is the wait until the window of a refused client ends. */
    hit(client: string): { allowed: boolean; retryAfterSeconds: number } {
      const time = now()
      for (const [key, window] of windows) {
        if (window.resetAt > time) break
        windows.delete(key)
      }
      let window = windows.get(client)
      if (!window) {
        if (windows.size >= maxClients) windows.delete(windows.keys().next().value as string)
        window = { count: 0, resetAt: time + windowMs }
        windows.set(client, window)
      }
      window.count += 1
      return { allowed: window.count <= max, retryAfterSeconds: Math.ceil((window.resetAt - time) / MS_PER_SECOND) }
    },
    /** The number of tracked clients. */
    size: () => windows.size,
  }
}

/** The key of a client: an IPv4 address as it is, an IPv6 address as its /64 prefix. `undefined` for a non-address. */
export function clientKey(address: string): string | undefined {
  const bare = address.split('%')[0] ?? ''
  const mapped = IPV4_MAPPED.exec(bare)
  if (mapped) return mapped[1]
  const family = isIP(bare)
  if (family === 4) return bare
  if (family !== 6) return undefined

  const [head = '', tail] = bare.split('::')
  const start = head ? head.split(':') : []
  const end = tail ? tail.split(':') : []
  const groups =
    tail === undefined ? start : [...start, ...Array<string>(IPV6_GROUPS - start.length - end.length).fill('0'), ...end]
  const prefix = groups.slice(0, IPV6_PREFIX_GROUPS).map((group) => parseInt(group, 16).toString(16))
  return `${prefix.join(':')}::/64`
}

/**
 * The client of a request: the socket address, or with `proxyHops` trusted proxies in front, the address that the
 * nearest trusted proxy appended to X-Forwarded-For. Entries to the left of it are written by the client and not trusted.
 * `undefined` when the address is not known, for example when the header of the proxy is missing.
 */
function clientOf(c: Context, proxyHops: number): string | undefined {
  if (proxyHops > 0) {
    const forwarded = (c.req.header('x-forwarded-for') ?? '').split(',').map((entry) => entry.trim())
    const address = forwarded.length >= proxyHops ? forwarded.at(-proxyHops) : undefined
    return address ? clientKey(address) : undefined
  }
  try {
    const address = getConnInfo(c).remote.address
    return address ? clientKey(address) : undefined
  } catch {
    return undefined
  }
}

/**
 * Limits every route, so that a route added later is limited as well. /health is the probe of the host and is not
 * limited. /rpc and /swap have their own counters: each request there costs a call to a metered service (the paid RPC,
 * and the Jupiter quota of the whole backend).
 * A request whose client is not known is not counted: one shared counter would let a single caller block everyone.
 */
export function rateLimit(settings: Config['rateLimit']): MiddlewareHandler {
  const { windowMs, maxRequests, rpcMaxRequests, swapMaxRequests, maxClients, proxyHops } = settings
  const general = createRateLimiter(windowMs, maxRequests, maxClients)
  const rpc = createRateLimiter(windowMs, rpcMaxRequests, maxClients)
  const swap = createRateLimiter(windowMs, swapMaxRequests, maxClients)
  const limiterOf = (path: string) => (path === RPC_PATH ? rpc : path === SWAP_PATH ? swap : general)
  let warned = false

  return async (c, next) => {
    if (c.req.path === HEALTH_PATH) return next()
    const client = clientOf(c, proxyHops)
    if (client === undefined) {
      if (!warned) {
        warned = true
        console.warn(
          proxyHops > 0
            ? 'rate limit: X-Forwarded-For has fewer entries than RATE_LIMIT_PROXY_HOPS; those requests are not limited. Check the proxy setting.'
            : 'rate limit: the client address is not known; those requests are not limited',
        )
      }
      return next()
    }
    const { allowed, retryAfterSeconds } = limiterOf(c.req.path).hit(client)
    if (!allowed) {
      c.header('retry-after', String(retryAfterSeconds))
      return c.json({ error: 'rate_limited' }, 429)
    }
    return next()
  }
}
