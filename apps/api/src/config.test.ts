import { describe, expect, it } from 'vitest'

import { loadConfig } from './config'

const base = {
  PORT: '8787',
  COINGECKO_BASE_URL: 'https://api.coingecko.example/api/v3',
  COINGECKO_KEY_HEADER: 'x-cg-demo-api-key',
  ANGLER_BASE_URL: 'https://angler.example',
  SOLANA_RPC_URL: 'https://rpc.example',
  CACHE_TTL_SECONDS: '60',
}

describe('loadConfig', () => {
  it('falls back to demo mode when the Angler key is missing or blank', () => {
    expect(loadConfig(base).demo).toBe(true)
    expect(loadConfig({ ...base, ANGLER_API_KEY: '  ' }).demo).toBe(true)
  })

  it('leaves demo mode when an Angler key is set, unless DEMO_MODE forces it', () => {
    expect(loadConfig({ ...base, ANGLER_API_KEY: 'k' }).demo).toBe(false)
    expect(loadConfig({ ...base, ANGLER_API_KEY: 'k', DEMO_MODE: 'true' }).demo).toBe(true)
  })

  it('names the bad fields without echoing their values', () => {
    expect(() => loadConfig({ ...base, PORT: 'secret-value' })).toThrow(/^invalid environment: PORT$/)
  })
})
