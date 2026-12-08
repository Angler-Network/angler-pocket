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

  it('treats an empty DEMO_MODE as unset and refuses DEMO_MODE=false without a key', () => {
    expect(loadConfig({ ...base, DEMO_MODE: '' }).demo).toBe(true)
    expect(() => loadConfig({ ...base, DEMO_MODE: 'false' })).toThrow(/DEMO_MODE/)
  })

  it('rejects non-http URLs and ports that are not plain decimal in range', () => {
    expect(() => loadConfig({ ...base, SOLANA_RPC_URL: 'javascript:alert(1)' })).toThrow(/SOLANA_RPC_URL/)
    expect(() => loadConfig({ ...base, PORT: '0x10' })).toThrow(/PORT/)
    expect(() => loadConfig({ ...base, PORT: '99999' })).toThrow(/PORT/)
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

  it('keeps the After Hours window inside the 7 days of hourly prices', () => {
    expect(loadConfig(base).afterHours.windowHours).toBe(120)
    expect(loadConfig({ ...base, AFTER_HOURS_WINDOW_HOURS: '168' }).afterHours.windowHours).toBe(168)
    expect(() => loadConfig({ ...base, AFTER_HOURS_WINDOW_HOURS: '169' })).toThrow(/AFTER_HOURS_WINDOW_HOURS/)
  })

  it('names the bad fields without echoing their values', () => {
    expect(() => loadConfig({ ...base, PORT: 'secret-value' })).toThrow(/^invalid environment: PORT$/)
  })

  it('reads the minimum alert importance, 0 to 100, with a default', () => {
    expect(loadConfig(base).alerts.minImportance).toBe(35)
    expect(loadConfig({ ...base, ALERTS_MIN_IMPORTANCE: '60' }).alerts.minImportance).toBe(60)
    expect(() => loadConfig({ ...base, ALERTS_MIN_IMPORTANCE: '101' })).toThrow(/ALERTS_MIN_IMPORTANCE/)
  })
})
