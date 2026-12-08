import { mkdirSync, rmSync, writeFileSync } from 'node:fs'

import { loadConfig } from '../src/config'
import { createAnglerClient } from '../src/news/angler-client'
import type { AnglerNewsItem } from '../src/news/angler-schema'
import { fixturesDir, type Candle, type DemoToken } from '../src/news/demo/schema'
import { createCoingeckoRecorder, type MarketCoin } from './recording/coingecko'
import { pickCoins, toDemoToken } from './recording/pick-tokens'

const ECOSYSTEM_CATEGORY = 'solana-ecosystem'
const STABLECOIN_CATEGORY = 'stablecoins'
// Coingecko lists these under the solana-ecosystem category, but they track another asset, so news about them is not
// news about a token that the user chose: pegged, wrapped, bridged, tokenized and liquid-staking coins.
const NOT_AN_ASSET_CATEGORIES = [
  STABLECOIN_CATEGORY,
  'yield-bearing-stablecoins',
  'wrapped-tokens',
  'bridged-tokens',
  'real-world-assets-rwa',
  'liquid-staking-tokens',
]
const TOP_COINS = 12
const OHLC_DAYS = 30
const ANGLER_FETCH_LIMIT = 200
const MIN_IMPORTANCE = 30
const NEWS_PER_COIN = 8
const DAY_MS = 86_400_000

const config = loadConfig(process.env)
if (config.angler.apiKey === undefined) throw new Error('ANGLER_API_KEY is required to record the fixtures')

const coingecko = createCoingeckoRecorder(config.coingecko)
const angler = createAnglerClient({ baseUrl: config.angler.baseUrl, apiKey: config.angler.apiKey })

const ecosystem = await coingecko.markets(ECOSYSTEM_CATEGORY)
const excludedIds = new Set<string>()
let stablecoins: MarketCoin[] = []
for (const category of NOT_AN_ASSET_CATEGORIES) {
  const coins = await coingecko.markets(category)
  console.log(`excluded category ${category}: ${coins.length} coins`)
  if (category === STABLECOIN_CATEGORY) stablecoins = coins
  for (const coin of coins) excludedIds.add(coin.id)
}
const mints = await coingecko.solanaMints()
const picked = pickCoins(ecosystem, excludedIds, TOP_COINS)
console.log(`${ECOSYSTEM_CATEGORY}: ${ecosystem.length} coins, ${picked.map((coin) => coin.symbol).join(' ')} picked`)

const recorded = new Map<string, { news: AnglerNewsItem[]; candles: Candle[] }>()
const recordStart = Date.now()
for (const coin of picked) {
  const symbol = coin.symbol.toUpperCase()
  const candles = await coingecko.ohlc(coin.id, OHLC_DAYS)
  const windowStart = recordStart - (OHLC_DAYS - 1) * DAY_MS
  const news = (await angler.latest(symbol, ANGLER_FETCH_LIMIT))
    .filter((item) => item.lang === 'en' && item.importance_score >= MIN_IMPORTANCE)
    .filter((item) => Date.parse(item.published_at) >= windowStart)
    .slice(0, NEWS_PER_COIN)
  recorded.set(symbol, { news, candles })
  console.log(`${symbol}: ${news.length} news items, ${candles.length} candles`)
}

const tokens: DemoToken[] = [
  ...picked.map((coin) => toDemoToken(coin, mints.get(coin.id) ?? null, false)),
  ...stablecoins.flatMap((coin) => {
    const mint = mints.get(coin.id) ?? null
    return mint ? [toDemoToken(coin, mint, true)] : []
  }),
]

for (const dir of ['angler', 'coingecko']) rmSync(`${fixturesDir}${dir}`, { recursive: true, force: true })
mkdirSync(`${fixturesDir}angler`, { recursive: true })
mkdirSync(`${fixturesDir}coingecko`, { recursive: true })
const write = (path: string, json: string) => {
  writeFileSync(`${fixturesDir}${path}`, `${json}\n`)
}
const pretty = (data: unknown) => JSON.stringify(data, null, 2)
const candleRows = (candles: Candle[]) =>
  `{\n  "candles": [\n${candles.map((row) => `    ${JSON.stringify(row)}`).join(',\n')}\n  ]\n}`
write('manifest.json', pretty({ recordedAt: new Date().toISOString(), tokens }))
for (const [symbol, { news, candles }] of recorded) {
  write(`angler/${symbol}.json`, pretty({ items: news }))
  write(`coingecko/${symbol}.json`, candleRows(candles))
}
console.log(`recorded ${recorded.size} coins and ${tokens.length - recorded.size} stablecoins`)
