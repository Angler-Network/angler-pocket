import { describe, expect, it } from 'vitest'

import { createApp } from './app'
import { createRateLimiter } from './rate-limit'
import { testConfig } from './testing'

describe('createRateLimiter', () => {
  it('allows the maximum per window, refuses the rest with the wait, and starts a new window', () => {
    let time = 1_000
    const limiter = createRateLimiter(60_000, 2, () => time)
    expect(limiter.hit('a').allowed).toBe(true)
    expect(limiter.hit('a').allowed).toBe(true)
    time += 10_000
    expect(limiter.hit('a')).toEqual({ allowed: false, retryAfterSeconds: 50 })
    expect(limiter.hit('b').allowed).toBe(true)
    time += 51_000
    expect(limiter.hit('a').allowed).toBe(true)
  })
})

describe('rate limit on the routes', () => {
  const config = {
    ...testConfig,
    rateLimit: { windowMs: 60_000, maxRequests: 3, rpcMaxRequests: 1, proxyHops: 1 },
  }
  const from = (client: string) => ({ headers: { 'x-forwarded-for': client } })
  const rpc = (client: string) => ({
    method: 'POST',
    headers: { 'x-forwarded-for': client, 'content-type': 'application/json' },
    body: '{}',
  })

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

  it('counts every limited route together, and leaves /health alone', async () => {
    const app = createApp(config)
    expect((await app.request('/news', from('3.3.3.3'))).status).toBe(400)
    expect((await app.request('/tokens/x/news', from('3.3.3.3'))).status).toBe(400)
    expect((await app.request('/alerts', from('3.3.3.3'))).status).toBe(400)
    expect((await app.request('/news', from('3.3.3.3'))).status).toBe(429)
    for (let i = 0; i < 5; i += 1) expect((await app.request('/health', from('3.3.3.3'))).status).toBe(200)
  })

  it('limits /rpc by its own, stricter counter', async () => {
    const app = createApp(config)
    expect((await app.request('/rpc', rpc('4.4.4.4'))).status).toBe(400)
    expect((await app.request('/rpc', rpc('4.4.4.4'))).status).toBe(429)
    expect((await app.request('/news', from('4.4.4.4'))).status).toBe(400)
  })

  it('trusts only the address that the nearest proxy appended, not what the client wrote', async () => {
    const app = createApp(config)
    const request = (spoofed: string) => app.request('/news', from(`${spoofed}, 5.5.5.5`))
    for (let i = 0; i < 3; i += 1) expect((await request(`9.9.9.${i}`)).status).toBe(400)
    expect((await request('9.9.9.9')).status).toBe(429)
  })
})
