import { z } from 'zod'

import { tokenizedStockSchema } from './after-hours'

/** The most tickers that GET /earnings-events takes in one request. The backend refuses more, and the app cuts its list here. */
export const EARNINGS_TICKERS_MAX = 50

/** A company that reported earnings while its exchange is closed. The event lasts until the next open. */
export const earningsEventSchema = z.object({
  /** The ticker as the request wrote it. */
  ticker: z.string(),
  company: z.string(),
  /** When the SEC accepted the 8-K with item 2.02, the earnings release. */
  releasedAt: z.iso.datetime(),
  /** The next open of the exchange: the event ends then. */
  endsAt: z.iso.datetime(),
  /** The filing on sec.gov. */
  filingUrl: z.httpUrl(),
  /** The most liquid tokenized stock for the ticker. */
  token: tokenizedStockSchema,
  /** The price of the token at the release, null when the price history does not reach back to it. */
  priceAtReleaseUsd: z.number().positive().nullable(),
  /** Move of the token on Solana from the release to `asOf`, in percent. */
  moveSinceReleasePct: z.number().nullable(),
})
export type EarningsEvent = z.infer<typeof earningsEventSchema>

export const earningsEventsSchema = z.object({
  events: z.array(earningsEventSchema),
  /** Tickers whose filings could not be read (the SEC failed). No event for them does not mean no release: keep what the app has. */
  unavailable: z.array(z.string()),
  /** The instant that the events are active at and the prices are read for: now, or the recording time in demo mode. */
  asOf: z.iso.datetime(),
})
export type EarningsEvents = z.infer<typeof earningsEventsSchema>
