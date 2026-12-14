import { z } from 'zod'

import { solanaAddressSchema } from './schemas'

/** The most wallets that GET /smart-wallets/activity takes in one request. The backend refuses more, and the app cuts its list here. */
export const SMART_WALLETS_FOLLOW_MAX = 10

/** The fewest "bought before the news" notes for which the rate is shown. Under it the app shows the counts only. */
export const SMART_WALLET_MIN_NOTES_FOR_RATE = 3

/** A news note in which the wallet was a top net buyer before the news was published. */
export const smartWalletNoteSchema = z.object({
  id: z.union([z.string(), z.number()]).transform(String),
  symbol: z.string(),
  mint: z.string(),
  publishedAt: z.iso.datetime({ offset: true }),
  /** What the wallet bought net before the news, in USD. */
  netUsd: z.number(),
  /** Move of the pool price in the hour after the news, in percent. */
  priceAfterPct: z.number(),
})
export type SmartWalletNote = z.infer<typeof smartWalletNoteSchema>

/**
 * A wallet with its track record before news, from the Movers API. `n` notes where it bought before the news, `k` of them
 * where the price followed in the hour after. Correlation, not knowledge: nothing here says that a wallet knew anything.
 */
export const smartWalletSchema = z.object({
  wallet: solanaAddressSchema,
  n: z.number().int().nonnegative(),
  k: z.number().int().nonnegative(),
  /** k / n; null when there is no note. The app shows it only from SMART_WALLET_MIN_NOTES_FOR_RATE notes. */
  rate: z.number().nullable(),
  /** The wallet buys and sells heavily in the same windows or across many tokens: hidden from the list by default. */
  likelyMarketMaker: z.boolean(),
  lastNoteAt: z.iso.datetime({ offset: true }).nullable(),
  notes: z.array(smartWalletNoteSchema),
})
export type SmartWallet = z.infer<typeof smartWalletSchema>

export const smartWalletsSchema = z.array(smartWalletSchema)
export type SmartWallets = z.infer<typeof smartWalletsSchema>

/** A buy by a followed wallet, read from the chain. */
export const walletBuySchema = z.object({
  wallet: solanaAddressSchema,
  /** The signature of the transaction, the id of the buy. */
  signature: z.string(),
  at: z.iso.datetime(),
  mint: solanaAddressSchema,
  /** The symbol of the token when CoinGecko knows it, else null. */
  symbol: z.string().nullable(),
  /** What the wallet paid, in USD, from the stablecoin or the SOL it gave; null when no price is known. */
  amountUsd: z.number().nonnegative().nullable(),
  /** The first Angler news about the token published after the buy and within the window, else null. */
  news: z
    .object({
      id: z.union([z.string(), z.number()]).transform(String),
      title: z.string(),
      source: z.string(),
      publishedAt: z.iso.datetime({ offset: true }),
    })
    .nullable(),
})
export type WalletBuy = z.infer<typeof walletBuySchema>

export const walletActivitySchema = z.object({
  buys: z.array(walletBuySchema),
  /** Wallets whose transactions could not be read now. No buy for them does not mean no trade: keep what the app has. */
  unavailable: z.array(solanaAddressSchema),
  /** The instant that the buys are read up to: now, or the recording time in demo mode. */
  asOf: z.iso.datetime(),
})
export type WalletActivity = z.infer<typeof walletActivitySchema>
