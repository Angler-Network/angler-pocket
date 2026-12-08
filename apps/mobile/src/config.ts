import { solanaAddressSchema } from '@angler-pocket/shared'
import { z } from 'zod'

const API_RPC_PATH = '/rpc'

const envSchema = z.object({
  EXPO_PUBLIC_API_URL: z.httpUrl(),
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

const apiUrl = parsed.data.EXPO_PUBLIC_API_URL.replace(/\/+$/, '')

export const config = {
  apiUrl,
  apiTimeoutMs: 30_000,
  rpcUrl: `${apiUrl}${API_RPC_PATH}`,
  /** Public address the "Try a sample wallet" button loads; the button is hidden when unset. */
  sampleWallet: parsed.data.EXPO_PUBLIC_SAMPLE_WALLET,
} as const

export type AppConfig = typeof config

export const app = {
  name: 'Angler Pocket',
} as const

export const links = {
  coingecko: 'https://www.coingecko.com/en/api?utm_source=angler-pocket&utm_medium=referral',
} as const

export const fonts = {
  medium: 'Sora_500Medium',
  semibold: 'Sora_600SemiBold',
} as const

// Primary .skr names and Seeker Genesis Tokens rarely change; spare the RPC on every mount.
export const WALLET_QUERY_STALE_MS = 60 * 60 * 1000

// Prices move constantly, but the API caches for a minute; refetching sooner only repeats the cached answer.
export const PORTFOLIO_QUERY_STALE_MS = 30 * 1000
// One retry rides out a passing blip; more would keep the loading state up for minutes on a dead server.
export const QUERY_RETRIES = 1

export const NEWS_QUERY_STALE_MS = 60 * 1000
// The API default cap (NEWS_MAX_MINTS in apps/api); a larger list is a 400.
export const NEWS_MAX_MINTS = 20

export const signIn = {
  expirySeconds: 60,
  nonceAlphabet: 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789',
  nonceLength: 16,
  resourcePath: '/settings',
  // SIWS wallets compare the domain with the origin of the requesting service, which is our API.
  domain: new URL(apiUrl).host,
} as const

// Candles and news move on the order of minutes; the backend caches them for CACHE_TTL_SECONDS as well.
export const TOKEN_QUERY_STALE_MS = 5 * 60 * 1000

// News ages read "5m ago"; once a minute is fine enough.
export const NEWS_CLOCK_MS = 60 * 1000
