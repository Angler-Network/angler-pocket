import type { CoingeckoData } from '../coingecko'
import type { Config } from '../core/config'
import type { NewsDeps } from '../news/service'
import { MAX_NEWS_LIMIT, newsForMint } from '../news/service'
import type { LiveSources } from './live-sources'
import type { Fetch } from '../core/upstream'
import { createActivityService, type ActivityService } from '../smart-wallets/activity'
import { createWalletChain } from '../smart-wallets/chain'
import { createDemoActivity, createDemoTrackRecord } from '../demo/smart-wallets'
import { createTrackRecord, type TrackRecord } from '../smart-wallets/movers-track-record'

export type SmartWalletsDeps = {
  trackRecord: TrackRecord
  activity: ActivityService
  /** The clock that the lookback of a request is measured by: the recording time in demo mode. */
  now(): Date
}

/** A buy asks for the news of a token, not for the price reaction of each story. */
function withoutReactions(news: NewsDeps): NewsDeps {
  return { ...news, market: { ...news.market, prices: { series: () => Promise.resolve(null) } } }
}

/** Demo mode (no live sources) serves the recorded track records and no chain read; live mode reads Movers and the chain. */
export function createSmartWalletsDeps(
  config: Config,
  { market }: CoingeckoData,
  sources: LiveSources | null,
  news: NewsDeps,
  fetchImpl: Fetch = fetch,
): SmartWalletsDeps {
  if (sources === null) {
    const activity = createDemoActivity()
    return { trackRecord: createDemoTrackRecord(), activity, now: () => activity.now() }
  }
  const settings = config.smartWallets
  const reactionless = withoutReactions(news)
  return {
    trackRecord: createTrackRecord(settings, config.upstreamTimeoutMs, fetchImpl),
    now: () => new Date(),
    activity: createActivityService(
      { ...settings, quoteMint: config.swap.quoteMint },
      {
        now: () => new Date(),
        chain: createWalletChain(
          {
            url: config.solanaRpcUrl,
            timeoutMs: config.rpcTimeoutMs,
            concurrency: settings.rpcConcurrency,
            maxPending: settings.maxPendingCalls,
          },
          fetchImpl,
        ),
        stablecoins: sources.stablecoins,
        snapshots: (mints) => market.snapshots(mints),
        newsAfter: async (mint, since) => (await newsForMint(reactionless, mint, MAX_NEWS_LIMIT, since))?.items ?? [],
      },
    ),
  }
}
