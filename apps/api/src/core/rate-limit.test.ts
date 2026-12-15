import { afterEach, describe, expect, it, vi } from 'vitest'

import { createApp } from '../app'
import { clientKey, createRateLimiter } from './rate-limit'
import { testConfig } from '../../test-support/helpers'

describe('createRateLimiter', () => {
  it('allows the maximum per window, refuses the rest with the wait, and starts a new window', () => {
    let time = 1_000
    const limiter = createRateLimiter(60_000, 2, 100, () => time)
    expect(limiter.hit('a').allowed).toBe(true)
    expect(limiter.hit('a').allowed).toBe(true)
    time += 10_000
    expect(limiter.hit('a')).toEqual({ allowed: false, retryAfterSeconds: 50 })
    expect(limiter.hit('b').allowed).toBe(true)
    time += 51_000
    expect(limiter.hit('a').allowed).toBe(true)
  })

  it('drops expired windows, so the memory follows the active clients', () => {
    let time = 0
    const limiter = createRateLimiter(1_000, 1, 100, () => time)
    for (let i = 0; i < 50; i += 1) limiter.hit(`client-${i}`)
    expect(limiter.size()).toBe(50)
    time += 1_000
    limiter.hit('late')
    expect(limiter.size()).toBe(1)
  })

  it('tracks at most the given number of clients and drops the window that ends first', () => {
    let time = 0
    const limiter = createRateLimiter(60_000, 1, 2, () => time)
    limiter.hit('a')
    time += 1_000
    limiter.hit('b')
    time += 1_000
    limiter.hit('c')
    expect(limiter.size()).toBe(2)
    expect(limiter.hit('b').allowed).toBe(false)
    expect(limiter.hit('a').allowed).toBe(true)
  })
})

describe('clientKey', () => {
  it('keeps an IPv4 address and reads an IPv4 mapped IPv6 address as IPv4', () => {
    expect(clientKey('203.0.113.7')).toBe('203.0.113.7')
    expect(clientKey('::ffff:203.0.113.7')).toBe('203.0.113.7')
  })

  it('counts every address in one IPv6 /64 as one client, in any spelling', () => {
    const key = clientKey('2001:db8:1:2:aaaa:bbbb:cccc:dddd')
    expect(clientKey('2001:0db8:0001:0002::1')).toBe(key)
    expect(clientKey('2001:DB8:1:2:ffff::')).toBe(key)
    expect(clientKey('fe80::1%eth0')).toBe(clientKey('fe80::2'))
    expect(clientKey('2001:db8:1:3::1')).not.toBe(key)
    expect(clientKey('::1')).toBe('0:0:0:0::/64')
  })

  it('has no key for what is not an address', () => {
    expect(clientKey('unknown')).toBeUndefined()
    expect(clientKey('')).toBeUndefined()
  })
})

describe('rate limit on the routes', () => {
  const settings = {
    windowMs: 60_000,
    maxRequests: 3,
    rpcMaxRequests: 1,
    swapMaxRequests: 2,
    maxClients: 100,
    proxyHops: 1,
  }
  const config = { ...testConfig, rateLimit: settings }
  const direct = { ...testConfig, rateLimit: { ...settings, proxyHops: 0 } }

  const from = (client: string) => ({ headers: { 'x-forwarded-for': client } })
  const rpc = (client: string) => ({
    method: 'POST',
    headers: { 'x-forwarded-for': client, 'content-type': 'application/json' },
    body: '{}',
  })
  const socket = (remoteAddress: string) => ({ incoming: { socket: { remoteAddress } } })

  afterEach(() => vi.restoreAllMocks())

  it('answers 429 with Retry-After after the maximum, per client', async () => {
    const app = createApp(config)
    const wallet = '/portfolio/not-an-address'
    for (let i = 0; i < 3; i += 1) expect((await app.request(wallet, from('1.1.1.1'))).status).toBe(400)
    const refused = await app.request(wallet, from('1.1.1.1'))
    expect(refused.status).toBe(429)
    expect(await refused.json()).toEqual({ error: 'rate_limited' })
    expect(Number(refused.headers.get('retry-after'))).toBeGreaterThan(0)
    expect((await app.request(wallet, from('2.2.2.2'))).status).toBe(400)
  })

  it('counts every route together, including a route that does not exist, and leaves /health alone', async () => {
    const app = createApp(config)
    expect((await app.request('/news', from('3.3.3.3'))).status).toBe(400)
    expect((await app.request('/alerts', from('3.3.3.3'))).status).toBe(400)
    expect((await app.request('/not-a-route', from('3.3.3.3'))).status).toBe(404)
    expect((await app.request('/news', from('3.3.3.3'))).status).toBe(429)
    for (let i = 0; i < 5; i += 1) expect((await app.request('/health', from('3.3.3.3'))).status).toBe(200)
  })

  it('limits /rpc by its own, stricter counter', async () => {
    const app = createApp(config)
    expect((await app.request('/rpc', rpc('4.4.4.4'))).status).toBe(400)
    expect((await app.request('/rpc', rpc('4.4.4.4'))).status).toBe(429)
    expect((await app.request('/news', from('4.4.4.4'))).status).toBe(400)
  })

  it('limits /swap by its own counter, below the general one', async () => {
    const app = createApp(config)
    const swap = (client: string) =>
      app.request('/swap', rpc(client).method === 'POST' ? { ...rpc(client), body: '{}' } : {})
    expect((await swap('8.8.8.8')).status).toBe(400)
    expect((await swap('8.8.8.8')).status).toBe(400)
    expect((await swap('8.8.8.8')).status).toBe(429)
    expect((await app.request('/news', from('8.8.8.8'))).status).toBe(400)
  })

  it('trusts only the address that the nearest proxy appended, not what the client wrote', async () => {
    const app = createApp(config)
    const request = (spoofed: string) => app.request('/news', from(`${spoofed}, 5.5.5.5`))
    for (let i = 0; i < 3; i += 1) expect((await request(`9.9.9.${i}`)).status).toBe(400)
    expect((await request('9.9.9.9')).status).toBe(429)
  })

  it('with no proxy configured, ignores X-Forwarded-For and counts the socket address', async () => {
    const app = createApp(direct)
    const request = (spoofed: string) => app.request('/news', from(spoofed), socket('6.6.6.6'))
    for (let i = 0; i < 3; i += 1) expect((await request(`9.9.8.${i}`)).status).toBe(400)
    expect((await request('9.9.8.9')).status).toBe(429)
    expect((await app.request('/news', from('9.9.8.9'), socket('6.6.6.7'))).status).toBe(400)
  })

  it('counts an IPv6 client by its /64, so a rotating address does not give a new allowance', async () => {
    const app = createApp(direct)
    const request = (n: number) => app.request('/news', undefined, socket(`2001:db8:a:b::${n.toString(16)}`))
    for (let i = 1; i <= 3; i += 1) expect((await request(i)).status).toBe(400)
    expect((await request(4)).status).toBe(429)
  })

  it('does not count a request whose client is not known, and says so once', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined)
    const app = createApp(config)
    for (let i = 0; i < 6; i += 1) expect((await app.request('/news')).status).toBe(400)
    for (let i = 0; i < 6; i += 1) expect((await app.request('/news', from('not-an-address'))).status).toBe(400)
    expect(warn).toHaveBeenCalledTimes(1)
    expect((await app.request('/news', from('7.7.7.7'))).status).toBe(400)
  })

  it('does not count a request without a socket address when no proxy is configured', async () => {
    vi.spyOn(console, 'warn').mockImplementation(() => undefined)
    const app = createApp(direct)
    for (let i = 0; i < 6; i += 1) expect((await app.request('/news')).status).toBe(400)
  })
})
