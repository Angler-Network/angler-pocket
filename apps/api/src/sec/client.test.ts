import { describe, expect, it, vi } from 'vitest'

import { jsonResponse, testConfig } from '../../test-support/helpers'
import { createSecClient, SecBusyError, secSpelling } from './client'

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

  it('names the company of a ticker with its 10 digit CIK', async () => {
    const sec = createSecClient(testConfig, () => Promise.resolve(jsonResponse(companyTickers)))
    expect(await sec.company('BF.B')).toEqual({ cik: '0000014693', title: 'BROWN FORMAN CORP' })
    expect(await sec.company('LLOY.L')).toBeNull()
  })
})

describe('SEC hosts', () => {
  it('sends its User-Agent only to SEC hosts', () => {
    const fetchImpl = vi.fn(() => Promise.resolve(jsonResponse(companyTickers)))
    for (const sec of [
      { baseUrl: 'https://sec.test' },
      { baseUrl: 'https://www.sec.gov.evil.test' },
      { baseUrl: 'http://www.sec.gov' },
      { dataBaseUrl: 'https://data.sec.test' },
    ]) {
      const config = { ...testConfig, sec: { ...testConfig.sec, ...sec } }
      expect(() => createSecClient(config, fetchImpl)).toThrow('does not talk to')
    }
    expect(fetchImpl).not.toHaveBeenCalled()
  })
})

describe('SEC earnings filings', () => {
  const submissions = {
    filings: {
      recent: {
        accessionNumber: [
          '0001045810-26-000090',
          '0001045810-26-000088',
          '0001045810-26-000070',
          '0001045810-26-000060',
        ],
        acceptanceDateTime: [
          '2026-11-18T13:00:00.000Z',
          '2026-11-17T21:20:51.000Z',
          '2026-10-01T12:00:00.000Z',
          'not a time',
        ],
        form: ['10-Q', '8-K', '8-K', '8-K'],
        items: ['', '2.02,9.01', '5.02', '2.02'],
        primaryDocument: ['q.htm', 'nvda-20261117.htm', 'x.htm', 'y.htm'],
      },
    },
  }

  it('keeps the 8-K filings with item 2.02, newest first, with the link to the document', async () => {
    const fetchImpl = vi.fn(() => Promise.resolve(jsonResponse(submissions)))
    const sec = createSecClient(testConfig, fetchImpl)
    expect(await sec.earningsFilings('0001045810')).toEqual([
      {
        accession: '0001045810-26-000088',
        acceptedAt: '2026-11-17T21:20:51.000Z',
        url: 'https://www.sec.gov/Archives/edgar/data/1045810/000104581026000088/nvda-20261117.htm',
      },
    ])
    const [url] = fetchImpl.mock.calls[0] as unknown as [URL]
    expect(url.href).toBe('https://data.sec.gov/submissions/CIK0001045810.json')
  })

  it('starts requests apart by the configured gap, however many are asked for at once', async () => {
    // Fake timers: the gap is checked exactly, not against a busy runner's clock.
    vi.useFakeTimers()
    try {
      const starts: number[] = []
      const fetchImpl = vi.fn(() => {
        starts.push(Date.now())
        return Promise.resolve(jsonResponse(submissions))
      })
      const gap = 40
      const config = { ...testConfig, sec: { ...testConfig.sec, requestGapMs: gap } }
      const sec = createSecClient(config, fetchImpl)
      const all = Promise.all(['0000000001', '0000000002', '0000000003'].map((cik) => sec.earningsFilings(cik)))
      await vi.advanceTimersByTimeAsync(gap * 3)
      await all
      expect(starts).toHaveLength(3)
      expect((starts[1] ?? 0) - (starts[0] ?? 0)).toBe(gap)
      expect((starts[2] ?? 0) - (starts[1] ?? 0)).toBe(gap)
    } finally {
      vi.useRealTimers()
    }
  })

  it('refuses a request that would wait longer than the cap for its turn, instead of queueing it', async () => {
    const config = { ...testConfig, sec: { ...testConfig.sec, requestGapMs: 40, maxWaitMs: 60 } }
    const sec = createSecClient(config, () => Promise.resolve(jsonResponse(submissions)))
    const ciks = ['0000000001', '0000000002', '0000000003', '0000000004', '0000000005']
    const results = await Promise.allSettled(ciks.map((cik) => sec.earningsFilings(cik)))
    expect(results.some((result) => result.status === 'rejected' && result.reason instanceof SecBusyError)).toBe(true)
    expect(results[0]?.status).toBe('fulfilled')
  })

  it('skips a filing whose time has no zone, because it cannot be placed on the clock of the exchange', async () => {
    const naive = {
      filings: {
        recent: {
          ...submissions.filings.recent,
          acceptanceDateTime: ['2026-11-18T13:00:00', '2026-11-17 21:20:51', '2026-10-01T12:00:00', 'x'],
        },
      },
    }
    const sec = createSecClient(testConfig, () => Promise.resolve(jsonResponse(naive)))
    expect(await sec.earningsFilings('0001045810')).toEqual([])
  })
})
