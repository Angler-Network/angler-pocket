import { APP_ICON_FILE, solanaAddressSchema } from '@angler-pocket/shared'
import { z } from 'zod'

import { apiUrlSchema } from './lib/api-url'

const API_RPC_PATH = '/rpc'

const envSchema = z.object({
  EXPO_PUBLIC_API_URL: apiUrlSchema,
  EXPO_PUBLIC_SAMPLE_WALLET: z.preprocess(
    (value) => (value === '' ? undefined : value),
    solanaAddressSchema.optional(),
  ),
})

// Expo inlines EXPO_PUBLIC_* at build time only when read as literal member expressions.
const parsed = envSchema.safeParse({
  EXPO_PUBLIC_API_URL: process.env.EXPO_PUBLIC_API_URL,
  EXPO_PUBLIC_SAMPLE_WALLET: process.env.EXPO_PUBLIC_SAMPLE_WALLET,
})
if (!parsed.success) {
  throw new Error(
    'EXPO_PUBLIC_API_URL is missing or not an http(s) URL, or EXPO_PUBLIC_SAMPLE_WALLET is not a Solana address; copy apps/mobile/.env.example to .env',
  )
}

// Android blocks cleartext HTTP outside debug builds, so a release build with an http backend would only fail on use.
if (process.env.NODE_ENV === 'production' && !parsed.data.EXPO_PUBLIC_API_URL.startsWith('https://')) {
  throw new Error('EXPO_PUBLIC_API_URL must be an https URL in a release build')
}

const apiUrl = parsed.data.EXPO_PUBLIC_API_URL.replace(/\/+$/, '')

export const config = {
  apiUrl,
  apiTimeoutMs: 30_000,
  rpcUrl: `${apiUrl}${API_RPC_PATH}`,
  /** Public address the "Try a sample wallet" button loads; the button is hidden when unset. */
  sampleWallet: parsed.data.EXPO_PUBLIC_SAMPLE_WALLET,
} as const

export const app = {
  name: 'Angler Pocket',
} as const

// What a wallet sheet shows of the app. The origin is the one of our backend, which serves the icon and the Digital Asset
// Links file (assetlinks.json) that let the wallet verify the app against it; the app scheme can do neither. The icon is
// relative to the origin with no leading slash (see APP_ICON_FILE).
export const identity = {
  name: app.name,
  uri: new URL(apiUrl).origin,
  icon: APP_ICON_FILE,
} as const

export const links = {
  coingecko: 'https://www.coingecko.com/en/api?utm_source=angler-pocket&utm_medium=referral',
  explorerTransaction: 'https://solscan.io/tx/',
  // A pool of Solana by its address, on the onchain pages of Coingecko.
  pool: 'https://www.geckoterminal.com/solana/pools/',
  // The deep link of the app (the scheme of app.json), for a widget row that opens a story.
  appUrl: 'anglerpocket://',
  // The About card of Settings.
  website: 'https://pocket.angler.network',
  github: 'https://github.com/Angler-Network/angler-pocket',
} as const

export const fonts = {
  medium: 'Sora_500Medium',
  semibold: 'Sora_600SemiBold',
} as const

// Primary .skr names and Seeker Genesis Tokens rarely change; spare the RPC on every mount.
export const WALLET_QUERY_STALE_MS = 60 * 60 * 1000

// Whether the backend serves recorded data is fixed for as long as it runs.
export const HEALTH_QUERY_STALE_MS = 10 * 60 * 1000

// Prices move constantly, but the API caches for a minute; refetching sooner only repeats the cached answer.
export const PORTFOLIO_QUERY_STALE_MS = 30 * 1000
// One retry rides out a passing blip; more would keep the loading state up for minutes on a dead server.
export const QUERY_RETRIES = 1

export const NEWS_QUERY_STALE_MS = 60 * 1000
// The most items the API serves in one /news answer (MAX_LIMIT in apps/api): the feed is as long as it can be.
export const NEWS_FEED_LIMIT = 50
// One filter chip per held token, biggest positions first; a wallet can hold hundreds of tokens.
export const NEWS_FILTER_CHIPS = 10
export const signIn = {
  expirySeconds: 60,
  nonceAlphabet: 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789',
  nonceLength: 16,
  resourcePath: '/settings',
  // SIWS wallets compare the domain with the origin of the requesting service, which is our API.
  domain: new URL(apiUrl).host,
  statement: `Sign in to ${app.name}`,
  // The address of the wallet that signed in; it counts only while that wallet is the connected one.
  walletStorageKey: 'angler-pocket.signed-in-wallet',
} as const

export const themePreference = {
  storageKey: 'angler-pocket.theme',
  // The product is used at night: a first run opens dark whatever the phone is set to.
  initial: 'dark',
} as const

export const welcome = {
  storageKey: 'angler-pocket.welcome-seen',
} as const

// Candles and news move on the order of minutes; the backend caches them for CACHE_TTL_SECONDS as well.
export const TOKEN_QUERY_STALE_MS = 5 * 60 * 1000

// The venues of a stock and their 24h volume change slowly; the backend caches the Coingecko read as well.
export const STOCK_VENUES_QUERY_STALE_MS = 10 * 60 * 1000

// The estimate of the next open changes with the price; the backend builds it from the board it caches as well.
export const STOCK_NEXT_OPEN_QUERY_STALE_MS = 5 * 60 * 1000

// News ages read "5m ago"; once a minute is fine enough.
export const NEWS_CLOCK_MS = 60 * 1000

// The feed follows the news and the moves; the backend caches them for CACHE_TTL_SECONDS as well.
export const AFTER_HOURS_QUERY_STALE_MS = 2 * 60 * 1000

// The quote of a swap is signed within the seconds the backend gives it; the clock of the screen ticks this often.
export const SWAP_CLOCK_MS = 1000

// The countdown in the header of the Markets screen; the last minutes show the minute, so it ticks well inside one.
export const MARKET_CLOCK_MS = 15 * 1000

// A feed that still says closed after the next open is refetched this often until the backend cache catches up.
export const MARKET_REFRESH_RETRY_MS = 30 * 1000

// After the bell the moves since the close rest on a candle that has hardly begun and read 0.00% for most stocks. For
// this long the Markets screen sorts by liquidity and says "Just closed" instead of a move.
export const JUST_CLOSED_MS = 30 * 60 * 1000

// While a close is that fresh the feed is read again this often, so the moves appear as they happen.
export const JUST_CLOSED_REFETCH_MS = 60 * 1000

export const marketClock = {
  // US exchanges (NYSE, Nasdaq) keep New York time. The calendar gives the instants; this names the zone to show them in.
  timeZone: 'America/New_York',
  zoneLabel: 'ET',
} as const

// Stocks the empty Following list offers to follow, the most liquid first.
export const FOLLOW_SUGGESTIONS = 5

// Loading states draw the shape of what is coming in chip-coloured blocks, pulsing slowly, instead of a spinner.
export const skeleton = {
  pulseDuration: '1.4s',
  pulseOpacity: 0.5,
  // Rows of a list that has not loaded; a news card shows fewer, as its rows are taller.
  listRows: 4,
  newsRows: 3,
} as const

// Rows of a holdings card before its "Show all" row, as the wallet table of Angler Trade folds the rest away.
export const PORTFOLIO_VISIBLE_ROWS = 8

export const board = {
  // The last board is kept here, so the screen shows it at once on the next start.
  storageKey: 'angler-pocket.board',
  skeletonRows: 8,
} as const

// The limits of the backend search (`/stocks/search`): a query outside them is refused with a 400.
export const stockSearch = {
  minLength: 1,
  maxLength: 40,
  debounceMs: 300,
  staleMs: 60 * 1000,
} as const

// The line in a row of the board, in dp.
export const sparkline = {
  width: 64,
  height: 28,
  strokeWidth: 1.5,
} as const

export const following = {
  storageKey: 'angler-pocket.following',
  // Set when the first Follow has asked for alerts, so the question comes once.
  alertsPromptKey: 'angler-pocket.follow-alerts-asked',
} as const

// The rules a user sets per stock for its After Hours alerts: the choices on the stock screen, and where they are saved.
export const alertRules = {
  storageKey: 'angler-pocket.alert-rules',
  // Percent of move since the last close that an alert waits for.
  moveChoicesPct: [1, 2, 3, 5],
  // The least liquidity of the top pool, in USD, that an alert waits for.
  liquidityChoicesUsd: [100_000, 1_000_000, 5_000_000],
} as const

export const widget = {
  storageKey: 'angler-pocket.widget-snapshot',
  // The rows of the After Hours widget; more would not fit the size the widget is declared with.
  afterHoursRows: 3,
  // The holdings the Portfolio widget lists under its total.
  portfolioRows: 3,
  // The two widgets of app.json, by their names.
  portfolioName: 'Portfolio',
  afterHoursName: 'AfterHours',
} as const

export const swap = {
  // What the Buy button of a notification spends, in USDC: the trade is prepared with it, and the wallet shows it before it signs.
  quickBuyAmount: '10',
  // The token a stock is bought and sold for: the quote token of the backend (SWAP_QUOTE_MINT), whose balance the screen shows
  // before there is a quote.
  quoteMint: 'EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v',
  quoteSymbol: 'USDC',
  // The amount chips: dollars of the quote token on a buy, percent of the holding on a sell (100 is the whole holding).
  buyChips: ['10', '25', '50', '100'],
  sellChipPercents: [25, 50, 100],
  // The quote is asked for by itself once the typed amount has not changed for this long.
  quoteDebounceMs: 500,
  // A trade that costs this many percent more than the price shown (or pays this many percent less) carries a warning.
  warnPriceGapPct: 1,
} as const

export const alerts = {
  // Every tokenized stock is a US listing; the backend has the sessions of XNYS only, which Nasdaq shares. The Markets
  // header and the trade screen name it the same way.
  marketName: 'Wall Street',
  // Android WorkManager runs periodic work at most every 15 minutes.
  pollMinutes: 15,
  // A poll asks this far before its last check, so news that reached the backend late is still found; ids stop repeats.
  overlapMinutes: 30,
  rememberedIds: 100,
  // More new items than this in one poll become one summary notification.
  maxPerPoll: 3,
  // High importance, so an alert pops up as a banner. Android keeps the importance a channel was made with, so a new
  // importance needs a new id; the channel of the old id is deleted at start-up.
  channelId: 'news-alerts-high',
  retiredChannelId: 'news-alerts',
  channelName: 'News alerts',
  // The categories that give an After Hours alert its buttons: Buy only, or Buy and Sell for a stock the wallet holds.
  buyCategoryId: 'after-hours-buy',
  // The ongoing notification of an earnings night has its own channel, with no sound: it updates in place on every poll.
  earningsChannelId: 'earnings-night',
  earningsChannelName: 'Earnings night',
  earningsIdPrefix: 'earnings-',
  earningsStorageKey: 'angler-pocket.earnings-night',
  // A backend clock that differs from the phone by more than this is a recording (demo mode): the night is replayed from now.
  earningsRecordedAfterMs: 60 * 60 * 1000,
  tradeCategoryId: 'after-hours-trade',
  // What each alert read when it was made, for the "since your alert" card: how many alerts are kept, and how many new
  // stories the card lists.
  snapshotsStorageKey: 'angler-pocket.alert-snapshots',
  snapshotsKept: 30,
  sinceStoriesMax: 3,
  storageKey: 'angler-pocket.alerts',
  taskName: 'angler-pocket.alerts-poll',
} as const

export const smartWallets = {
  // One list of followed wallets per signed-in address: the key is this prefix and the address.
  followKeyPrefix: 'angler-pocket.smart-wallets-followed.',
  // Where the poll keeps what it has told the user: the last read per wallet and the buys and news it notified.
  activityStorageKey: 'angler-pocket.smart-wallets-activity',
  // The list is a track record of past news: a minute of staleness changes nothing.
  staleMs: 60 * 1000,
  // News can come out up to an hour after a buy, so a poll asks back this far; the remembered keys stop repeats.
  lookbackMinutes: 90,
  rememberedKeys: 200,
  // More new buys than this in one poll become one summary notification.
  maxPerPoll: 3,
} as const

// Fewer stories than this since the close and the News segment says it is quiet and opens the earlier stories.
export const QUIET_NEWS_BELOW = 3

// Text shared into the app: how much of it is read and how many searches it may cost (see features/share).
export const shareTarget = {
  maxTextLength: 600,
  maxLookups: 8,
  minNameLength: 4,
  // A shared link is asked about once; a second open of the screen within this time uses the answer.
  storyStaleMs: 60 * 1000,
  // The search of the backend reads English news only; the related items of a story can be in other languages.
  languageCaption: 'English link search · related coverage may include other languages',
} as const

// The versions of a stock change as slowly as its venues; the backend reads them from caches as well.
export const STOCK_VERSIONS_QUERY_STALE_MS = 10 * 60 * 1000

// Two versions moved since a headline over closed hourly candles: a quarter of an hour of staleness changes nothing.
export const HEADLINE_COMPARISON_QUERY_STALE_MS = 15 * 60 * 1000

// A version counts as one to buy when the top pool of its token holds at least this many USD.
export const STOCK_VERSION_MIN_LIQUIDITY_USD = 100_000
