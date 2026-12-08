import { mkdirSync, rmSync, writeFileSync } from 'node:fs'

import { loadConfig } from '../src/config'
import { createAnglerClient } from '../src/news/angler-client'
import type { AnglerNewsItem } from '../src/news/angler-schema'
import { fixturesDir, type Candle, type DemoToken } from '../src/news/demo/schema'
import { createCoingeckoRecorder, type MarketCoin } from './recording/coingecko'
import { RECORDER } from './recording/config'
import { pickCandidates, solanaMint, toDemoToken } from './recording/pick-tokens'

const DAY_MS = 86_400_000

const config = loadConfig(process.env)
if (config.angler.apiKey === undefined) throw new Error('ANGLER_API_KEY is required to record the fixtures')

const coingecko = createCoingeckoRecorder(config)
const angler = createAnglerClient(config)

const ecosystem = await coingecko.markets(RECORDER.ecosystemCategory)
const excludedIds = new Set<string>()
let stablecoins: MarketCoin[] = []
for (const category of RECORDER.notAnAssetCategories) {
  const coins = await coingecko.markets(category)
  console.log(`excluded category ${category}: ${coins.length} coins`)
  if (category === RECORDER.stablecoinCategory) stablecoins = coins
  for (const coin of coins) excludedIds.add(coin.id)
}
const platforms = await coingecko.platforms()
const candidates = pickCandidates(ecosystem, excludedIds, platforms, RECORDER.candidateCoins)
console.log(`${RECORDER.ecosystemCategory}: ${ecosystem.length} coins, ${candidates.length} candidates`)

const recordStart = Date.now()
const windowStart = recordStart - (RECORDER.ohlcDays - 1) * DAY_MS
const recorded = new Map<string, { token: DemoToken; news: AnglerNewsItem[]; candles: Candle[] }>()
for (const { coin, mint } of candidates) {
  if (recorded.size === RECORDER.topCoins) break
  const symbol = coin.symbol.toUpperCase()
  const news = (await angler.latest(symbol, RECORDER.anglerFetchLimit))
    .filter((item) => item.lang === RECORDER.newsLanguage && item.importance_score >= RECORDER.minImportance)
    .filter((item) => Date.parse(item.published_at) >= windowStart)
    .slice(0, RECORDER.newsPerCoin)
  if (news.length === 0) {
    console.log(`${symbol}: no news, skipped`)
    continue
  }
  const candles = await coingecko.ohlc(coin.id)
  recorded.set(symbol, { token: toDemoToken(coin, mint, false), news, candles })
  console.log(`${symbol}: ${news.length} news items, ${candles.length} candles`)
}

const stablecoinTokens = stablecoins.flatMap((coin) => {
  const mint = solanaMint(platforms.get(coin.id))
  return mint === null ? [] : [toDemoToken(coin, mint, true)]
})
const tokens = [...[...recorded.values()].map(({ token }) => token), ...stablecoinTokens]

for (const dir of ['angler', 'coingecko']) rmSync(`${fixturesDir}${dir}`, { recursive: true, force: true })
mkdirSync(`${fixturesDir}angler`, { recursive: true })
mkdirSync(`${fixturesDir}coingecko`, { recursive: true })
const write = (path: string, json: string) => {
  writeFileSync(`${fixturesDir}${path}`, `${json}\n`)
}
const pretty = (data: unknown) => JSON.stringify(data, null, 2)
const candleRows = (candles: Candle[]) =>
  `{\n  "candles": [\n${candles.map((row) => `    ${JSON.stringify(row)}`).join(',\n')}\n  ]\n}`
write('manifest.json', pretty({ recordedAt: new Date(recordStart).toISOString(), tokens }))
for (const [symbol, { news, candles }] of recorded) {
  write(`angler/${symbol}.json`, pretty({ items: news }))
  write(`coingecko/${symbol}.json`, candleRows(candles))
}
console.log(`recorded ${recorded.size} coins and ${stablecoinTokens.length} stablecoins`)
