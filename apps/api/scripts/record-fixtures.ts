import { mkdirSync, rmSync, writeFileSync } from 'node:fs'

import { solanaAddressSchema } from '@angler-pocket/shared'

import { loadConfig } from '../src/config'
import { RECORDED_OHLC_DAYS } from '../src/demo/ohlc-sources'
import { fixturesDir, type Candle, type DemoToken } from '../src/demo/schema'
import { createAnglerClient } from '../src/news/angler-client'
import type { AnglerNewsItem } from '../src/news/angler-schema'
import { createCoingeckoRecorder, type MarketCoin } from './recording/coingecko'
import { RECORDER } from './recording/config'
import { pickCandidates, solanaMint, toDemoToken } from './recording/pick-tokens'
import { coinIdsByMint, readHeldBalances } from './recording/wallet'

const DAY_MS = 86_400_000
const NEWS_WINDOW_DAYS = 30

const config = loadConfig(process.env)
if (config.angler.apiKey === undefined) throw new Error('ANGLER_API_KEY is required to record the fixtures')
const wallet = solanaAddressSchema.parse(process.argv[2] ?? process.env.SAMPLE_WALLET)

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
const windowStart = recordStart - (NEWS_WINDOW_DAYS - 1) * DAY_MS
const newsTokens = new Map<string, { token: DemoToken; coinId: string; news: AnglerNewsItem[] }>()
for (const { coin, mint } of candidates) {
  if (newsTokens.size === RECORDER.topCoins) break
  const symbol = coin.symbol.toUpperCase()
  const news = (await angler.latest(symbol, RECORDER.anglerFetchLimit))
    .filter((item) => item.lang === RECORDER.newsLanguage && item.importance_score >= RECORDER.minImportance)
    .filter((item) => Date.parse(item.published_at) >= windowStart)
    .slice(0, RECORDER.newsPerCoin)
  if (news.length === 0) {
    console.log(`${symbol}: no news, skipped`)
    continue
  }
  newsTokens.set(symbol, { token: toDemoToken(coin, mint, false), coinId: coin.id, news })
  console.log(`${symbol}: ${news.length} news items`)
}

// The wallet tokens that Coingecko prices, the most valuable first.
const coinIds = coinIdsByMint(platforms)
const held = (await readHeldBalances(config, wallet)).flatMap(({ mint, amount }) => {
  const coinId = coinIds.get(mint)
  return coinId === undefined ? [] : [{ mint, amount, coinId }]
})
const priceRows = new Map(
  (
    await coingecko.prices([
      ...new Set([...held.map((h) => h.coinId), ...[...newsTokens.values()].map((n) => n.coinId)]),
    ])
  ).map((row) => [row.id, row]),
)
const walletTokens = held
  .map((entry) => ({ ...entry, valueUsd: entry.amount * (priceRows.get(entry.coinId)?.current_price ?? 0) }))
  .filter((entry) => entry.valueUsd >= config.portfolio.minValueUsd)
  .sort((a, b) => b.valueUsd - a.valueUsd)
  .slice(0, RECORDER.walletMaxTokens)
console.log(`${wallet}: ${held.length} priced tokens held, ${walletTokens.length} recorded`)

const coinsToRecord = new Map<string, string>([
  ...walletTokens.map((entry) => [entry.mint, entry.coinId] as const),
  ...[...newsTokens.values()].map((entry) => [entry.token.mint, entry.coinId] as const),
])
const ohlcv = new Map<string, Record<number, Candle[]>>()
for (const [mint, coinId] of coinsToRecord) {
  const byDays: Record<number, Candle[]> = {}
  for (const days of RECORDED_OHLC_DAYS) byDays[days] = await coingecko.ohlc(coinId, days)
  ohlcv.set(mint, byDays)
  console.log(`${coinId}: candles for ${RECORDED_OHLC_DAYS.join(', ')} days`)
}

const snapshots = [...coinsToRecord].flatMap(([mint, coinId]) => {
  const row = priceRows.get(coinId)
  return row === undefined
    ? []
    : [
        {
          mint,
          symbol: row.symbol.toUpperCase(),
          name: row.name,
          logoUrl: row.image,
          priceUsd: row.current_price,
          change24hPct: row.price_change_percentage_24h,
        },
      ]
})

const stablecoinTokens = stablecoins.flatMap((coin) => {
  const mint = solanaMint(platforms.get(coin.id))
  return mint === null ? [] : [toDemoToken(coin, mint, true)]
})
const tokens = [...[...newsTokens.values()].map(({ token }) => token), ...stablecoinTokens]

for (const dir of ['angler', 'coingecko', 'ohlcv', 'portfolio']) {
  rmSync(`${fixturesDir}${dir}`, { recursive: true, force: true })
}
for (const dir of ['angler', 'ohlcv', 'portfolio']) mkdirSync(`${fixturesDir}${dir}`, { recursive: true })
const write = (path: string, json: string) => {
  writeFileSync(`${fixturesDir}${path}`, `${json}\n`)
}
const pretty = (data: unknown) => JSON.stringify(data, null, 2)
const rows = (candles: Candle[]) => `[\n${candles.map((row) => `    ${JSON.stringify(row)}`).join(',\n')}\n  ]`
const ohlcvJson = (byDays: Record<number, Candle[]>) =>
  `{\n${Object.entries(byDays)
    .map(([days, candles]) => `  "${days}": ${rows(candles)}`)
    .join(',\n')}\n}`

write('manifest.json', pretty({ recordedAt: new Date(recordStart).toISOString(), tokens }))
for (const [symbol, { news }] of newsTokens) write(`angler/${symbol}.json`, pretty({ items: news }))
for (const [mint, byDays] of ohlcv) write(`ohlcv/${mint}.json`, ohlcvJson(byDays))
write('portfolio/wallet.json', pretty({ wallet, balances: walletTokens.map(({ mint, amount }) => ({ mint, amount })) }))
write('portfolio/snapshots.json', pretty({ snapshots }))
console.log(
  `recorded ${newsTokens.size} news coins, ${walletTokens.length} wallet tokens and ${stablecoinTokens.length} stablecoins`,
)
