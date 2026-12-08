import { z } from 'zod'

import { TtlCache } from '../cache'
import type { Config } from '../config'
import { fetchJson, type Fetch } from '../upstream'
import { SEC_HOSTS } from './hosts'

const SERVICE = 'sec'
const COMPANY_TICKERS_PATH = '/files/company_tickers.json'
const MS_PER_SECOND = 1000
const CACHE_KEY = 'company-tickers'
const CIK_LENGTH = 10
const acceptedSchema = z.iso.datetime()
const EARNINGS_FORM = '8-K'
// Item 2.02 of an 8-K is "Results of Operations and Financial Condition": the earnings release.
const EARNINGS_ITEM = '2.02'

const companyTickersSchema = z.record(
  z.string(),
  z.object({ cik_str: z.number().int().positive(), ticker: z.string(), title: z.string() }),
)

// EDGAR sends the recent filings as parallel arrays.
const submissionsSchema = z.object({
  filings: z.object({
    recent: z.object({
      accessionNumber: z.array(z.string()),
      acceptanceDateTime: z.array(z.string()),
      form: z.array(z.string()),
      items: z.array(z.string()),
      primaryDocument: z.array(z.string()),
    }),
  }),
})

/** The wait for a turn at the SEC is longer than the configured cap: the request is refused, not queued. */
export class SecBusyError extends Error {
  constructor() {
    super('the SEC client has too many requests waiting')
    this.name = 'SecBusyError'
  }
}

/** Angler writes a US share class with a dot (`BF.B`); the SEC writes it with a hyphen (`BF-B`). */
export function secSpelling(ticker: string): string {
  return ticker.trim().toUpperCase().replace('.', '-')
}

export type SecCompany = {
  /** The 10 digit CIK that the submissions of EDGAR are named by. */
  cik: string
  title: string
}

/** An 8-K with item 2.02: the earnings release of a company. */
export type EarningsFiling = {
  accession: string
  /** When EDGAR accepted the filing, as an ISO time in UTC. */
  acceptedAt: string
  url: string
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
  const { baseUrl, dataBaseUrl, userAgent, tickersTtlSeconds, submissionsTtlSeconds, requestGapMs, maxWaitMs } =
    config.sec
  if (userAgent === undefined) throw new Error('SEC_USER_AGENT is required for the live SEC client')
  assertSecHost(new URL(baseUrl))
  assertSecHost(new URL(dataBaseUrl))
  const companies = new TtlCache<ReadonlyMap<string, SecCompany>>(tickersTtlSeconds * MS_PER_SECOND, now)
  const filings = new TtlCache<EarningsFiling[]>(submissionsTtlSeconds * MS_PER_SECOND, now)

  // Requests start at least `requestGapMs` apart, however many are asked for at once.
  let nextStart = 0
  async function paced<T>(request: () => Promise<T>): Promise<T> {
    const start = Math.max(now(), nextStart)
    if (start - now() > maxWaitMs) throw new SecBusyError()
    nextStart = start + requestGapMs
    if (start > now()) await new Promise((resolve) => setTimeout(resolve, start - now()))
    return request()
  }

  // The header is made here and nowhere else, and it goes only to SEC hosts.
  const get = <T>(url: URL, schema: z.ZodType<T>) => {
    assertSecHost(url)
    return paced(() =>
      fetchJson({
        fetchImpl,
        service: SERVICE,
        url,
        init: { headers: { 'user-agent': userAgent, accept: 'application/json' } },
        schema,
        timeoutMs: config.upstreamTimeoutMs,
      }),
    )
  }

  async function listedCompanies(): Promise<ReadonlyMap<string, SecCompany>> {
    const list = await get(new URL(COMPANY_TICKERS_PATH, baseUrl), companyTickersSchema)
    return new Map(
      Object.values(list).map((company) => [
        company.ticker.toUpperCase(),
        { cik: String(company.cik_str).padStart(CIK_LENGTH, '0'), title: company.title },
      ]),
    )
  }

  async function readEarningsFilings(cik: string): Promise<EarningsFiling[]> {
    const { recent } = (await get(new URL(`/submissions/CIK${cik}.json`, dataBaseUrl), submissionsSchema)).filings
    const found: EarningsFiling[] = []
    recent.form.forEach((form, i) => {
      const accession = recent.accessionNumber[i]
      const accepted = acceptedSchema.safeParse(recent.acceptanceDateTime[i])
      const document = recent.primaryDocument[i]
      const isEarnings = form === EARNINGS_FORM && (recent.items[i] ?? '').split(',').includes(EARNINGS_ITEM)
      if (!isEarnings || accession === undefined || document === undefined || !accepted.success) return
      const folder = accession.replaceAll('-', '')
      found.push({
        accession,
        acceptedAt: new Date(accepted.data).toISOString(),
        url: new URL(`/Archives/edgar/data/${Number(cik)}/${folder}/${document}`, baseUrl).href,
      })
    })
    return found.sort((a, b) => b.acceptedAt.localeCompare(a.acceptedAt))
  }

  return {
    /** The company of a ticker, as Angler writes it, when the SEC lists it as a US company. */
    async company(ticker: string): Promise<SecCompany | null> {
      return (await companies.load(CACHE_KEY, listedCompanies)).get(secSpelling(ticker)) ?? null
    },

    /** True when the ticker, as Angler writes it, is in the SEC list of US listed companies. */
    async isUsListed(ticker: string): Promise<boolean> {
      return (await this.company(ticker)) !== null
    },

    /** The earnings releases among the recent filings of a company, newest first. */
    earningsFilings(cik: string): Promise<EarningsFiling[]> {
      return filings.load(cik, () => readEarningsFilings(cik))
    },
  }
}

export type SecClient = ReturnType<typeof createSecClient>
