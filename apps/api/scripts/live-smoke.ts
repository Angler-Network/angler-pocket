import { readFileSync } from 'node:fs'

import { afterHoursFeedSchema, healthSchema, portfolioSchema } from '@angler-pocket/shared'
import type { z } from 'zod'

import { fixturesDir } from '../src/demo/schema'
import { checkStockPrices } from './smoke/stock-prices'

/**
 * Asks the public API (LIVE_API_URL) what a user needs: it is live and not the demo, the After Hours feed has news, and a
 * public wallet from the recorded fixtures is valued, and the price of each tokenized stock with a multiplier is near its
 * Coingecko all-venue price (the guard of the multiplier division). Prints one line for each check that failed and exits 1.
 */
const REQUEST_TIMEOUT_MS = 30_000

const baseUrl = process.env.LIVE_API_URL?.replace(/\/+$/, '')
if (!baseUrl) throw new Error('LIVE_API_URL is not set')

const wallet = (JSON.parse(readFileSync(`${fixturesDir}portfolio/wallet.json`, 'utf8')) as { wallet: string }).wallet

async function get<T>(path: string, schema: z.ZodType<T>): Promise<T> {
  const response = await fetch(`${baseUrl}${path}`, { signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS) })
  if (!response.ok) throw new Error(`answered ${response.status}`)
  const parsed = schema.safeParse(await response.json())
  if (!parsed.success) throw new Error(`the body breaks the contract at ${parsed.error.issues[0]?.path.join('.')}`)
  return parsed.data
}

const checks: [name: string, run: () => Promise<void>][] = [
  [
    '/health says ok and not demo',
    async () => {
      const health = await get('/health', healthSchema)
      if (health.demo) throw new Error('the API runs in demo mode')
    },
  ],
  [
    '/after-hours has news',
    async () => {
      if ((await get('/after-hours', afterHoursFeedSchema)).items.length === 0) throw new Error('the feed is empty')
    },
  ],
  [
    'the price of a stock with a multiplier is near its Coingecko all-venue price',
    async () => {
      console.log(`     ${await checkStockPrices(await get('/after-hours', afterHoursFeedSchema))}`)
    },
  ],
  [
    `/portfolio of a public wallet has value`,
    async () => {
      if ((await get(`/portfolio/${wallet}`, portfolioSchema)).totalValueUsd <= 0)
        throw new Error('the wallet has no value')
    },
  ],
]

const failures: string[] = []
for (const [name, run] of checks) {
  try {
    await run()
    console.log(`ok   ${name}`)
  } catch (error) {
    failures.push(`${name}: ${error instanceof Error ? error.message : 'failed'}`)
    console.log(`FAIL ${failures.at(-1)}`)
  }
}
process.exit(failures.length === 0 ? 0 : 1)
