import { z } from 'zod'

import { blankToUndefined, csv, slice } from './slice'

// Headlines that forecast or list instead of reporting: "can jump 84% by December 2027", "could", "top 5".
const DEFAULT_ALERT_SKIP_PATTERNS = [
  String.raw`\bcan (?:jump|soar|surge|rise|double)\b`,
  String.raw`\bcould\b`,
  String.raw`\bforecasts?\b`,
  String.raw`\bprice predictions?\b`,
  String.raw`\btop \d+\b`,
  String.raw`\d+(?:\.\d+)?%.*\bby\b.*\b(?:19|20)\d\d\b`,
].join(',')

/**
 * The one-page site of the app, served by this API to requests for `host`. The download button and its QR code point to
 * `/download`, which redirects to the arm64 APK of the latest release, read from `releaseApiUrl` every `releaseTtlSeconds`.
 * The page shows the `marqueeStocks` first stocks of the board and the `alertCards` newest stories with a move, read at most `marketTimeoutMs` before the page goes without.
 * The GitHub button shows the stars of `repoApiUrl`, kept for `starsTtlSeconds`. The footer links Angler and the data
 * source in `links`, and "Watch the demo" goes to `demoVideoUrl` (a page to watch the video) when it is set; the
 * demo section then embeds it through the player URL of `embeds` for YouTube and Vimeo, and links to it for any other host. The phone plates draw the
 * `plateRows` first stocks of the board, a quote of `quoteUsdc` USDC for `quoteTicker`, and the bells on the clock of
 * `exchangeTimeZone`, named `exchangeZoneLabel`.
 */
export const landing = slice(
  {
    LANDING_HOST: z.string().trim().min(1).default('pocket.angler.network'),
    LANDING_RELEASE_API_URL: z
      .url()
      .default('https://api.github.com/repos/Angler-Network/angler-pocket/releases/latest'),
    LANDING_REPO_URL: z.url().default('https://github.com/Angler-Network/angler-pocket'),
    LANDING_API_URL: z.url().default('https://pocket-api.angler.network'),
    LANDING_RELEASE_TTL_SECONDS: z.coerce.number().int().positive().default(30),
    LANDING_MARQUEE_STOCKS: z.coerce.number().int().positive().default(24),
    LANDING_ALERT_CARDS: z.coerce.number().int().positive().default(4),
    LANDING_ALERT_MIN_MOVE_PCT: z.coerce.number().nonnegative().default(1),
    LANDING_ALERT_SKIP_PATTERNS: z
      .string()
      .default(DEFAULT_ALERT_SKIP_PATTERNS)
      .transform((value, ctx) => {
        try {
          return csv(value).map((pattern) => new RegExp(pattern, 'i'))
        } catch (error) {
          ctx.addIssue({ code: 'custom', message: `not a regular expression: ${String(error)}` })
          return z.NEVER
        }
      }),
    LANDING_MARKET_TIMEOUT_MS: z.coerce.number().int().positive().default(1000),
    LANDING_REPO_API_URL: z.url().default('https://api.github.com/repos/Angler-Network/angler-pocket'),
    LANDING_STARS_TTL_SECONDS: z.coerce.number().int().positive().default(3600),
    LANDING_ANGLER_URL: z.url().default('https://www.angler.network'),
    LANDING_COINGECKO_URL: z.url().default('https://www.coingecko.com/en/api'),
    DEMO_VIDEO_URL: z.preprocess(blankToUndefined, z.url().optional()),
    LANDING_YOUTUBE_EMBED_URL: z.url().default('https://www.youtube-nocookie.com/embed/'),
    LANDING_VIMEO_EMBED_URL: z.url().default('https://player.vimeo.com/video/'),
    LANDING_EXCHANGE_TIME_ZONE: z.string().trim().min(1).default('America/New_York'),
    LANDING_EXCHANGE_ZONE_LABEL: z.string().trim().min(1).default('ET'),
    LANDING_QUOTE_TICKER: z.string().trim().min(1).default('NVDA'),
    LANDING_QUOTE_USDC: z.coerce.number().positive().default(10),
    LANDING_PLATE_ROWS: z.coerce.number().int().positive().default(7),
  },
  (e) => ({
    landing: {
      host: e.LANDING_HOST.toLowerCase(),
      releaseApiUrl: e.LANDING_RELEASE_API_URL,
      repoUrl: e.LANDING_REPO_URL.replace(/\/$/, ''),
      apiUrl: e.LANDING_API_URL.replace(/\/$/, ''),
      releaseTtlSeconds: e.LANDING_RELEASE_TTL_SECONDS,
      marqueeStocks: e.LANDING_MARQUEE_STOCKS,
      alertCards: e.LANDING_ALERT_CARDS,
      /** A story gets a card only when its token moved at least this much, in percent, since the close or the news. */
      alertMinMovePct: e.LANDING_ALERT_MIN_MOVE_PCT,
      /** Headlines that match one of these (forecasts, listicles) get no card. */
      alertSkipPatterns: e.LANDING_ALERT_SKIP_PATTERNS,
      marketTimeoutMs: e.LANDING_MARKET_TIMEOUT_MS,
      repoApiUrl: e.LANDING_REPO_API_URL,
      starsTtlSeconds: e.LANDING_STARS_TTL_SECONDS,
      demoVideoUrl: e.DEMO_VIDEO_URL,
      /** The player URLs that a video id is appended to. */
      embeds: { youtube: e.LANDING_YOUTUBE_EMBED_URL, vimeo: e.LANDING_VIMEO_EMBED_URL },
      links: {
        angler: e.LANDING_ANGLER_URL,
        coingecko: e.LANDING_COINGECKO_URL,
      },
      exchangeTimeZone: e.LANDING_EXCHANGE_TIME_ZONE,
      exchangeZoneLabel: e.LANDING_EXCHANGE_ZONE_LABEL,
      quoteTicker: e.LANDING_QUOTE_TICKER,
      quoteUsdc: e.LANDING_QUOTE_USDC,
      plateRows: e.LANDING_PLATE_ROWS,
    },
  }),
)
