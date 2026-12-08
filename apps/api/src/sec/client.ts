import { z } from 'zod'

import { TtlCache } from '../cache'
import type { Config } from '../config'
import { fetchJson, type Fetch } from '../upstream'
import { SEC_HOSTS } from './hosts'

const SERVICE = 'sec'
const COMPANY_TICKERS_PATH = '/files/company_tickers.json'
const MS_PER_SECOND = 1000
const CACHE_KEY = 'company-tickers'

const companyTickersSchema = z.record(z.string(), z.object({ ticker: z.string() }))

/** Angler writes a US share class with a dot (`BF.B`); the SEC writes it with a hyphen (`BF-B`). */
export function secSpelling(ticker: string): string {
  return ticker.trim().toUpperCase().replace('.', '-')
}

function assertSecHost(url: URL): void {
  if (url.protocol !== 'https:' || !SEC_HOSTS.includes(url.hostname)) {
    throw new Error(
      `the SEC client does not talk to ${url.hostname}: it sends a User-Agent with a contact only to SEC hosts`,
    )
  }
}

/** Shared by the features that need SEC data. The SEC allows under 10 requests per second and asks for a declared User-Agent. */
export function createSecClient(config: Config, fetchImpl: Fetch = fetch, now: () => number = Date.now) {
  const { baseUrl, userAgent, tickersTtlSeconds } = config.sec
  if (userAgent === undefined) throw new Error('SEC_USER_AGENT is required for the live SEC client')
  assertSecHost(new URL(baseUrl))
  const cache = new TtlCache<ReadonlySet<string>>(tickersTtlSeconds * MS_PER_SECOND, now)

  // The header is made here and nowhere else, and it goes only to SEC hosts.
  const get = <T>(url: URL, schema: z.ZodType<T>) => {
    assertSecHost(url)
    return fetchJson({
      fetchImpl,
      service: SERVICE,
      url,
      init: { headers: { 'user-agent': userAgent, accept: 'application/json' } },
      schema,
      timeoutMs: config.upstreamTimeoutMs,
    })
  }

  async function listedTickers(): Promise<ReadonlySet<string>> {
    const companies = await get(new URL(COMPANY_TICKERS_PATH, baseUrl), companyTickersSchema)
    return new Set(Object.values(companies).map((company) => company.ticker.toUpperCase()))
  }

  return {
    /** True when the ticker, as Angler writes it, is in the SEC list of US listed companies. */
    async isUsListed(ticker: string): Promise<boolean> {
      return (await cache.load(CACHE_KEY, listedTickers)).has(secSpelling(ticker))
    },
  }
}

export type SecClient = ReturnType<typeof createSecClient>
