import { APP_ICON_FILE } from '@angler-pocket/shared'

import { env } from './env'

const API_RPC_PATH = '/rpc'

export const config = {
  apiUrl: env.apiUrl,
  apiTimeoutMs: 30_000,
  rpcUrl: `${env.apiUrl}${API_RPC_PATH}`,
  /** Public address the "Try a sample wallet" button loads; the button is hidden when unset. */
  sampleWallet: env.sampleWallet,
} as const

export const app = {
  name: 'Angler Pocket',
} as const

// What a wallet sheet shows of the app. The origin is the one of our backend, which serves the icon and the Digital Asset
// Links file (assetlinks.json) that let the wallet verify the app against it; the app scheme can do neither. The icon is
// relative to the origin with no leading slash (see APP_ICON_FILE).
export const identity = {
  name: app.name,
  uri: new URL(env.apiUrl).origin,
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

export const signIn = {
  expirySeconds: 60,
  nonceAlphabet: 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789',
  nonceLength: 16,
  resourcePath: '/settings',
  // SIWS wallets compare the domain with the origin of the requesting service, which is our API.
  domain: new URL(env.apiUrl).host,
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

// Loading states draw the shape of what is coming in chip-coloured blocks, pulsing slowly, instead of a spinner.
export const skeleton = {
  pulseDuration: '1.4s',
  pulseOpacity: 0.5,
  // Rows of a list that has not loaded; a news card shows fewer, as its rows are taller.
  listRows: 4,
  newsRows: 3,
} as const
