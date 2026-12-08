import { describe, expect, it } from 'vitest'

import { loadConfig } from './config'

const base = {
  PORT: '8787',
  COINGECKO_BASE_URL: 'https://api.coingecko.example/api/v3',
  COINGECKO_PLAN: 'demo',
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

  it('treats an empty DEMO_MODE as unset and refuses DEMO_MODE=false without a key', () => {
    expect(loadConfig({ ...base, DEMO_MODE: '' }).demo).toBe(true)
    expect(() => loadConfig({ ...base, DEMO_MODE: 'false' })).toThrow(/DEMO_MODE/)
  })

  it('rejects non-http URLs and ports that are not plain decimal in range', () => {
    expect(() => loadConfig({ ...base, SOLANA_RPC_URL: 'javascript:alert(1)' })).toThrow(/SOLANA_RPC_URL/)
    expect(() => loadConfig({ ...base, PORT: '0x10' })).toThrow(/PORT/)
    expect(() => loadConfig({ ...base, PORT: '99999' })).toThrow(/PORT/)
  })

  it('derives the key header from the plan', () => {
    expect(loadConfig({ ...base, COINGECKO_PLAN: 'pro' }).coingecko.keyHeader).toBe('x-cg-pro-api-key')
  })

  it('names the bad fields without echoing their values', () => {
    expect(() => loadConfig({ ...base, PORT: 'secret-value' })).toThrow(/^invalid environment: PORT$/)
  })
})
