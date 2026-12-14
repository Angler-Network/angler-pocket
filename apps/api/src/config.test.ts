import { describe, expect, it } from 'vitest'

import { loadConfig } from './config'

const base = {
  PORT: '8787',
  COINGECKO_BASE_URL: 'https://api.coingecko.example/api/v3',
  COINGECKO_PLAN: 'demo',
  ANGLER_BASE_URL: 'https://angler.example',
  SOLANA_RPC_URL: 'https://rpc.example',
  RPC_TIMEOUT_MS: '10000',
  CACHE_TTL_SECONDS: '60',
}

describe('loadConfig', () => {
  it('falls back to demo mode when the Angler key is missing or blank', () => {
    expect(loadConfig(base).demo).toBe(true)
    expect(loadConfig({ ...base, ANGLER_API_KEY: '  ' }).demo).toBe(true)
  })

  it('leaves demo mode when an Angler key is set, unless DEMO_MODE forces it', () => {
    expect(loadConfig({ ...base, ANGLER_API_KEY: 'k', COINGECKO_API_KEY: 'c', SEC_USER_AGENT: 'a b@c.d' }).demo).toBe(
      false,
    )
    expect(loadConfig({ ...base, ANGLER_API_KEY: 'k', DEMO_MODE: 'true' }).demo).toBe(true)
  })

  // The image passes an empty GIT_COMMIT when it is built without the argument (the system test): /health says null.
  it.each([
    [{ GIT_COMMIT: 'abc1234' }, 'abc1234'],
    [{ GIT_COMMIT: '' }, null],
    [{}, null],
  ])('reads the commit of the image from %j as %j', (env, commit) => {
    expect(loadConfig({ ...base, ...env }).commit).toBe(commit)
  })

  it('treats an empty DEMO_MODE as unset and refuses DEMO_MODE=false without a key', () => {
    expect(loadConfig({ ...base, DEMO_MODE: '' }).demo).toBe(true)
    expect(() => loadConfig({ ...base, DEMO_MODE: 'false' })).toThrow(/DEMO_MODE/)
  })

  it('derives the key header from the plan and refuses a plan that does not match the host', () => {
    const pro = { ...base, COINGECKO_PLAN: 'pro', COINGECKO_BASE_URL: 'https://pro-api.coingecko.example/api/v3' }
    expect(loadConfig(pro).coingecko.keyHeader).toBe('x-cg-pro-api-key')
    expect(() => loadConfig({ ...base, COINGECKO_PLAN: 'pro' })).toThrow(/COINGECKO_PLAN/)
    expect(() => loadConfig({ ...pro, COINGECKO_PLAN: 'demo' })).toThrow(/COINGECKO_PLAN/)
  })

  it('refuses live mode without a Coingecko key', () => {
    expect(() => loadConfig({ ...base, ANGLER_API_KEY: 'k' })).toThrow(/COINGECKO_API_KEY/)
  })

  it('refuses live mode without a declared SEC User-Agent', () => {
    const live = { ...base, ANGLER_API_KEY: 'k', COINGECKO_API_KEY: 'c' }
    expect(() => loadConfig(live)).toThrow(/SEC_USER_AGENT/)
    expect(loadConfig({ ...live, SEC_USER_AGENT: 'AnglerPocket/0.1 a@b.c' }).sec.userAgent).toBe(
      'AnglerPocket/0.1 a@b.c',
    )
    expect(loadConfig(base).sec.userAgent).toBeUndefined()
  })

  it('accepts only a SEC host as the SEC base URL, because that host gets our contact', () => {
    expect(loadConfig({ ...base, SEC_BASE_URL: 'https://www.sec.gov' }).sec.baseUrl).toBe('https://www.sec.gov')
    expect(() => loadConfig({ ...base, SEC_BASE_URL: 'https://evil.example' })).toThrow(/SEC_BASE_URL/)
  })

  it('refuses a priority fee cap that the floor would break at the compute unit ceiling', () => {
    // 20,000 micro-lamports a unit over 1.4M units is 28,000 lamports.
    expect(loadConfig({ ...base, SWAP_MAX_PRIORITY_LAMPORTS: '28000' }).swap.maxPriorityLamports).toBe(28_000)
    expect(() => loadConfig({ ...base, SWAP_MAX_PRIORITY_LAMPORTS: '27999' })).toThrow(/SWAP_MAX_PRIORITY_LAMPORTS/)
  })

  it('names the bad fields without echoing their values', () => {
    expect(() => loadConfig({ ...base, PORT: 'secret-value' })).toThrow(/^invalid environment: PORT$/)
  })
})

describe('smart wallet settings', () => {
  it('has defaults for the Movers API and the activity feed', () => {
    expect(loadConfig(base).smartWallets).toEqual({
      moversBaseUrl: 'https://movers.angler.network',
      ttlSeconds: 300,
      maxWallets: 300,
      pageSize: 100,
      lookbackHours: 48,
      newsWindowHours: 24,
      minBuyUsd: 5,
      maxSignatures: 20,
      cacheSeconds: 10,
      txCacheSeconds: 600,
      rpcConcurrency: 4,
      maxPendingCalls: 500,
    })
  })

  it('reads them from the environment and refuses a limit that the RPC cannot serve', () => {
    const set = loadConfig({ ...base, MOVERS_BASE_URL: 'https://movers.example', WALLET_ACTIVITY_MAX_SIGNATURES: '50' })
    expect(set.smartWallets).toMatchObject({ moversBaseUrl: 'https://movers.example', maxSignatures: 50 })
    expect(() => loadConfig({ ...base, WALLET_ACTIVITY_MAX_SIGNATURES: '1001' })).toThrow(
      /WALLET_ACTIVITY_MAX_SIGNATURES/,
    )
    expect(() => loadConfig({ ...base, MOVERS_BASE_URL: 'not a url' })).toThrow(/MOVERS_BASE_URL/)
  })
})
