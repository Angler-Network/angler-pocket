import { describe, expect, it, vi } from 'vitest'

import { jsonResponse, testConfig } from '../testing'
import { createSecClient, secSpelling } from './client'

const companyTickers = {
  '0': { cik_str: 1045810, ticker: 'NVDA', title: 'NVIDIA CORP' },
  '1': { cik_str: 14693, ticker: 'BF-B', title: 'BROWN FORMAN CORP' },
}

describe('secSpelling', () => {
  it('writes the share class of Angler the way the SEC does', () => {
    expect(secSpelling('BF.B')).toBe('BF-B')
    expect(secSpelling(' nvda ')).toBe('NVDA')
  })
})

describe('SEC client', () => {
  it('declares its User-Agent and reads the list of US listed tickers', async () => {
    const fetchImpl = vi.fn(() => Promise.resolve(jsonResponse(companyTickers)))
    const sec = createSecClient(testConfig, fetchImpl)
    expect(await sec.isUsListed('NVDA')).toBe(true)
    expect(await sec.isUsListed('BF.B')).toBe(true)
    expect(await sec.isUsListed('BPL')).toBe(false)
    expect(await sec.isUsListed('LLOY.L')).toBe(false)

    const [url, init] = fetchImpl.mock.calls[0] as unknown as [URL, RequestInit]
    expect(url.href).toBe('https://www.sec.gov/files/company_tickers.json')
    expect(new Headers(init.headers).get('user-agent')).toBe(testConfig.sec.userAgent)
  })

  it('keeps the list in memory for the configured time, then reads it again', async () => {
    const fetchImpl = vi.fn(() => Promise.resolve(jsonResponse(companyTickers)))
    let now = 0
    const sec = createSecClient(testConfig, fetchImpl, () => now)
    await sec.isUsListed('NVDA')
    now += (testConfig.sec.tickersTtlSeconds - 1) * 1000
    await sec.isUsListed('NVDA')
    expect(fetchImpl).toHaveBeenCalledTimes(1)
    now += 2000
    await sec.isUsListed('NVDA')
    expect(fetchImpl).toHaveBeenCalledTimes(2)
  })

  it('refuses an answer that is not the list', async () => {
    const sec = createSecClient(testConfig, () => Promise.resolve(jsonResponse([{ ticker: 'NVDA' }])))
    await expect(sec.isUsListed('NVDA')).rejects.toThrow('failed validation')
  })

  it('needs a declared User-Agent', () => {
    const config = { ...testConfig, sec: { ...testConfig.sec, userAgent: undefined } }
    expect(() => createSecClient(config)).toThrow('SEC_USER_AGENT')
  })

  it('sends its User-Agent only to SEC hosts', () => {
    const fetchImpl = vi.fn(() => Promise.resolve(jsonResponse(companyTickers)))
    for (const baseUrl of ['https://sec.test', 'https://www.sec.gov.evil.test', 'http://www.sec.gov']) {
      const config = { ...testConfig, sec: { ...testConfig.sec, baseUrl } }
      expect(() => createSecClient(config, fetchImpl)).toThrow('does not talk to')
    }
    expect(fetchImpl).not.toHaveBeenCalled()
  })
})
