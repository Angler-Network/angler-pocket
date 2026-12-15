import { createCoingeckoClient } from '../../src/coingecko/client'
import { loadConfig } from '../../src/core/config'
import { createTickerMap } from '../../src/ticker-map/service'

const SAMPLE_SIZE = 12

const config = loadConfig(process.env)
if (config.coingecko.apiKey === undefined) throw new Error('COINGECKO_API_KEY is required')

let calls = 0
const countingFetch: typeof fetch = (input, init) => {
  calls += 1
  return fetch(input, init)
}

const map = await createTickerMap(config, createCoingeckoClient(config, countingFetch)).get()

console.log(JSON.stringify({ ...map.stats, coingeckoCalls: calls }, null, 2))
const byReason = new Map<string, number>()
for (const coin of map.ambiguous) byReason.set(coin.reason, (byReason.get(coin.reason) ?? 0) + 1)
console.log('ambiguous by reason:', Object.fromEntries(byReason))
for (const coin of map.ambiguous.slice(0, SAMPLE_SIZE)) console.log(`  ${coin.reason}  ${coin.symbol}  ${coin.name}`)
console.log('tickers with several tokens:')
for (const rows of [...map.byTicker.values()].filter((r) => r.length > 1).slice(0, SAMPLE_SIZE)) {
  console.log(`  ${rows[0]?.ticker}: ${rows.map((row) => `${row.symbol} (${row.issuer})`).join(', ')}`)
}
