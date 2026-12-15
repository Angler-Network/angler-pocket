import { mkdirSync, mkdtempSync, renameSync, rmSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'

import { solanaAddressSchema } from '@angler-pocket/shared'

import { createCoingeckoData } from '../src/coingecko'
import { loadConfig } from '../src/config'
import { fixturesDir, type DemoToken } from '../src/demo/schema'
import { createAnglerClient } from '../src/news/angler-client'
import type { AnglerNewsItem } from '../src/news/angler-schema'
import { createPortfolioService } from '../src/portfolio/service'
import type { TokenSnapshot } from '../src/portfolio/types'
import type { Fetch } from '../src/core/upstream'
import { createCoingeckoRecorder, type MarketCoin } from './recording/coingecko'
import { fixtureJson, recordAfterHours } from './recording/after-hours'
import { chartJson, recordCharts } from './recording/charts'
import { recordEarnings } from './recording/earnings'
import { recordSmartWallets } from './recording/smart-wallets'
import { RECORDER } from './recording/config'
import { pickCandidates, solanaMint, toDemoToken } from './recording/pick-tokens'
import { assertMarketClosed, forced } from './recording/market-guard'
import { retryingFetch } from './recording/retry'
import { pickSampleWallet } from './recording/sample-wallet'
import { createChainReader, readHeldBalances } from './recording/wallet'

const DAY_MS = 86_400_000
const NEWS_WINDOW_DAYS = 30

assertMarketClosed(new Date(), forced(process.argv))
const config = loadConfig(process.env)
if (config.angler.apiKey === undefined) throw new Error('ANGLER_API_KEY is required to record the fixtures')
if (config.coingecko.apiKey === undefined) throw new Error('COINGECKO_API_KEY is required to record the fixtures')
if (config.sec.userAgent === undefined) throw new Error('SEC_USER_AGENT is required to record the fixtures')
const chain = createChainReader(config)

// A wallet that is passed in is read first: a wrong address or an unreachable RPC fails before the slow steps.
const given = process.argv.slice(2).find((arg) => !arg.startsWith('--')) ?? process.env.SAMPLE_WALLET
const givenWallet = given ? solanaAddressSchema.parse(given) : null
if (givenWallet && (await readHeldBalances(chain, givenWallet)).length === 0) {
  throw new Error(`wallet ${givenWallet} holds nothing`)
}

// Every Coingecko call goes through one counted, retrying fetch; the live module serves the prices and the candles.
let coingeckoCalls = 0
const retrying = retryingFetch(config.upstreamTimeoutMs)
const coingeckoFetch: Fetch = (input, init) => {
  coingeckoCalls += 1
  return retrying(input, init)
}
const coingeckoData = createCoingeckoData(config, coingeckoFetch)
const { market } = coingeckoData
const coingecko = createCoingeckoRecorder(config, coingeckoFetch)
const angler = createAnglerClient(config, retrying)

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
const newsTokens = new Map<string, { token: DemoToken; news: AnglerNewsItem[] }>()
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
  newsTokens.set(symbol, { token: toDemoToken(coin, mint, false), news })
  console.log(`${symbol}: ${news.length} news items`)
}

// The feed is recorded first: its tokens are the tokenized stocks that the sample wallet is picked for.
const afterHours = await recordAfterHours(config, coingeckoData, retrying)

// The sample wallet is the ordinary wallet that holds the most tokenized stocks, then the most news tokens, from chain data.
let wallet = givenWallet
if (wallet === null) {
  const stockSnapshots = await market.snapshots(afterHours.mints)
  const newsSnapshots = await market.snapshots([...newsTokens.values()].map(({ token }) => token.mint))
  const picked = await pickSampleWallet(
    config,
    afterHours.mints.map((mint) => ({
      mint,
      symbol: stockSnapshots.get(mint)?.symbol ?? mint,
      priceUsd: stockSnapshots.get(mint)?.priceUsd ?? null,
    })),
    [...newsTokens.values()].map(({ token }) => ({
      mint: token.mint,
      symbol: token.symbol,
      priceUsd: newsSnapshots.get(token.mint)?.priceUsd ?? null,
    })),
    (mint) => coingecko.topHolders(mint),
  )
  console.log(
    `sample wallet ${picked.wallet} holds ${picked.stocks.join(', ')} and ${picked.tokens.join(', ')} (${picked.valueUsd.toFixed(2)} USD)`,
  )
  wallet = picked.wallet
}

// The holdings are what the live portfolio service keeps for the wallet: priced, above the dust and liquidity rules.
const portfolio = await createPortfolioService(config, chain, market).get(wallet)
const holdings = portfolio.holdings.slice(0, RECORDER.walletMaxTokens)
if (holdings.length === 0) throw new Error(`wallet ${wallet} has no priced holding above the dust rules`)
console.log(`${wallet}: ${portfolio.holdings.length} holdings, ${holdings.length} recorded`)

const mints = [
  ...new Set([...holdings.map((holding) => holding.mint), ...[...newsTokens.values()].map((n) => n.token.mint)]),
]
const snapshots = await market.snapshots(mints)
// The events are recorded with the feed: the tokens of their stories get a chart in the same run.
const earnings = await recordEarnings(config, coingeckoData, retrying)
const ohlcv = await recordCharts(market, [...mints, ...afterHours.mints, ...earnings.mints], afterHours.known)

// The recorded wallet is served for every wallet, so each of its tokens needs a price and a chart.
const servable = holdings.filter((holding) => ohlcv.has(holding.mint) && snapshots.get(holding.mint))
const recordedSnapshots = mints.flatMap((mint) => {
  const snapshot = snapshots.get(mint)
  return snapshot ? [snapshot satisfies TokenSnapshot] : []
})

const stablecoinTokens = stablecoins.flatMap((coin) => {
  const mint = solanaMint(platforms.get(coin.id))
  return mint === null ? [] : [toDemoToken(coin, mint, true)]
})
const tokens = [...[...newsTokens.values()].map(({ token }) => token), ...stablecoinTokens]

// Everything is written beside the fixtures first and moved in at the end, so a failed run leaves the old recording.
const target = fixturesDir.replace(/\/$/, '')
const staging = mkdtempSync(join(dirname(target), '.fixtures-'))
const GENERATED = ['manifest.json', 'after-hours.json', 'earnings.json', 'angler', 'ohlcv', 'portfolio']
for (const dir of GENERATED.slice(3)) mkdirSync(join(staging, dir))
const write = (path: string, json: string) => {
  writeFileSync(join(staging, path), `${json}\n`)
}
const pretty = (data: unknown) => JSON.stringify(data, null, 2)
write('after-hours.json', fixtureJson(afterHours.fixture))
write('earnings.json', fixtureJson(earnings.fixture))
write('manifest.json', pretty({ recordedAt: new Date(recordStart).toISOString(), tokens }))
for (const [symbol, { news }] of newsTokens) write(`angler/${symbol}.json`, pretty({ items: news }))
for (const [mint, byTimeframe] of ohlcv) write(`ohlcv/${mint}.json`, chartJson(byTimeframe))
write('portfolio/wallet.json', pretty({ wallet, balances: servable.map(({ mint, amount }) => ({ mint, amount })) }))
write('portfolio/snapshots.json', pretty({ snapshots: recordedSnapshots }))

rmSync(join(target, 'coingecko'), { recursive: true, force: true })
for (const name of GENERATED) {
  rmSync(join(target, name), { recursive: true, force: true })
  renameSync(join(staging, name), join(target, name))
}
rmSync(staging, { recursive: true, force: true })
console.log(
  `recorded ${newsTokens.size} news coins, ${servable.length} wallet tokens and ${stablecoinTokens.length} stablecoins for ${wallet}`,
)
console.log(
  `after hours: ${afterHours.items} feed items, ${afterHours.closedAtPublish} published while the market was closed`,
)
console.log(`earnings: ${earnings.events} events as of ${earnings.fixture.asOf}`)
// The track records are another upstream: when Movers cannot be read, the recording keeps the file that it has.
try {
  console.log(`smart wallets: ${await recordSmartWallets(config, retrying)} wallets`)
} catch (error) {
  console.warn(
    `smart wallets: not recorded, the old file stays (${error instanceof Error ? error.message : 'unknown'})`,
  )
}
console.log(`coingecko calls: ${coingeckoCalls} (categories, coin list, top holders, snapshots, pools, candles)`)
