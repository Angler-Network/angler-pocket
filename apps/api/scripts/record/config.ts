import { WSOL_MINT } from '../../src/solana/constants'

/** Every number and name that decides what the recording contains. */
export const RECORDER = {
  ecosystemCategory: 'solana-ecosystem',
  stablecoinCategory: 'stablecoins',
  // Coingecko lists these coins under the ecosystem category, but they track another asset, so news about them is not
  // news about a token that the user chose: pegged, wrapped, bridged, tokenized and liquid-staking coins.
  notAnAssetCategories: [
    'stablecoins',
    'yield-bearing-stablecoins',
    'wrapped-tokens',
    'bridged-tokens',
    'real-world-assets-rwa',
    'liquid-staking-tokens',
  ],
  /** Native coins have no mint on their own chain; the wrapped token stands for them on Solana. */
  nativeCoinMints: { solana: WSOL_MINT } as Readonly<Record<string, string>>,
  solanaPlatform: 'solana',
  symbolPattern: /^[A-Z0-9]{1,20}$/,
  marketsPageSize: 250,
  maxCategoryPages: 12,
  /** Coins that are looked at, by market cap, to find the ones that have news. */
  candidateCoins: 60,
  /** Coins that are kept: the top candidates with at least one news item. */
  topCoins: 12,
  /** Wallet tokens that are recorded, the most valuable first. */
  walletMaxTokens: 15,
  anglerFetchLimit: 200,
  minImportance: 30,
  newsPerCoin: 8,
  newsLanguage: 'en',
  /** Pause between two Coingecko calls; the Analyst plan allows far more, this only avoids a burst. */
  requestGapMs: 250,
  /** Earnings releases are looked for this far back; the hourly candles reach back 7 days, and the demo shows the hour after. */
  earningsLookbackDays: 6.9,
  /** The demo replays the newest release at this time after it. No company needs to report on the night of the recording. */
  earningsDemoOffsetMs: 3_600_000,
  earningsMaxEvents: 5,
  /**
   * The demo shows the recording at its own time, so it is recorded while the exchange is closed, with this long still to run
   * before the next open: a run takes minutes, and the feed reads the time at its start.
   */
  minClosedMinutes: 60,
  /** A request that fails with a rate limit, a 5xx, a timeout or a network error is tried again, with backoff. */
  retry: { maxAttempts: 6, baseWaitMs: 5_000, maxWaitMs: 120_000 },
  /** How the sample wallet is picked from the owners of the news tokens. */
  sampleWallet: {
    /** A wallet with more token accounts than this is a vault, an exchange or a bot, not a person. */
    maxTokenAccounts: 60,
    holdersPerToken: 20,
    maxCandidateOwners: 40,
    // Wallets that hold tokenized stocks hold SOL and little other crypto with news (recording of 12 December 2026).
    minNewsTokens: 1,
    /** A wallet worth more than this (USD, the stocks and news tokens it holds) is a whale, not a believable sample. */
    maxValueUsd: 250_000,
    rpcBatchSize: 100,
  },
} as const
