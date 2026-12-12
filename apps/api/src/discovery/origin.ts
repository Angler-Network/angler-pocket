import type { Context } from 'hono'

// A host name or address with an optional port: nothing that could add a line or a link to the guide.
const HOST = /^[A-Za-z0-9.-]+(?::\d{1,5})?$|^\[[0-9A-Fa-f:]+\](?::\d{1,5})?$/

const firstOf = (header: string | undefined) => header?.split(',')[0]?.trim()

/**
 * The address that the client used: `PUBLIC_API_URL` when it is set, else the one of the request. Behind a proxy that the
 * app trusts (`trustProxy`, the same trust as the rate limit), the proxy's `X-Forwarded-Proto` and `X-Forwarded-Host` say
 * what the client typed.
 */
export function originOf(c: Context, publicUrl: string | undefined, trustProxy: boolean): string {
  if (publicUrl !== undefined) return publicUrl
  const requested = new URL(c.req.url)
  if (!trustProxy) return requested.origin
  const proto = firstOf(c.req.header('x-forwarded-proto'))
  const host = firstOf(c.req.header('x-forwarded-host'))
  return `${proto === 'https' || proto === 'http' ? proto : requested.protocol.slice(0, -1)}://${
    host !== undefined && HOST.test(host) ? host : requested.host
  }`
}
