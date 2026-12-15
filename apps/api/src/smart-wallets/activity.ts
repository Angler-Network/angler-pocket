import type { NewsItem, WalletActivity, WalletBuy } from '@angler-pocket/shared'

import { TtlCache } from '../core/cache'
import type { Config } from '../config'
import type { StablecoinMints } from '../coingecko/stablecoins'
import type { SnapshotMap } from '../core/token-types'
import { WSOL_MINT } from '../solana/constants'
import { UpstreamError } from '../core/upstream'
import type { SignatureInfo, WalletChain } from './chain'
import { RpcBusyError } from './limiter'
import { amountUsdOf, mintsOf, parseBuys, type ParsedBuy } from './parse-buys'

const MS_PER_SECOND = 1000
const MS_PER_HOUR = 3_600_000
const SOLANA_SERVICE = 'solana-rpc'

export type ActivityDeps = {
  now(): Date
  chain: WalletChain
  stablecoins: StablecoinMints
  snapshots(mints: readonly string[]): Promise<SnapshotMap>
  /** The Angler news about the token published at or after `since`, newest first. */
  newsAfter(mint: string, since: Date): Promise<NewsItem[]>
}

export type ActivitySettings = Pick<
  Config['smartWallets'],
  'maxSignatures' | 'cacheSeconds' | 'txCacheSeconds' | 'newsWindowHours' | 'minBuyUsd'
> & { quoteMint: string }

export type ActivityService = {
  /** The buys that these wallets made since `since`, read from the chain. */
  activity(wallets: readonly string[], since: Date): Promise<WalletActivity>
}

type WalletRead = { buys: ParsedBuy[]; complete: boolean }

function warn(what: string, error: unknown): void {
  console.warn(`${what}: ${error instanceof Error ? error.message : 'unknown error'}`)
}

export function createActivityService(settings: ActivitySettings, deps: ActivityDeps): ActivityService {
  const { chain, stablecoins } = deps
  const signatureLists = new TtlCache<SignatureInfo[]>(settings.cacheSeconds * MS_PER_SECOND)
  // A finished transaction does not change, so what was read from it is kept longer than the list of signatures.
  const transactionBuys = new TtlCache<ParsedBuy[]>(settings.txCacheSeconds * MS_PER_SECOND)

  async function readTransaction(signature: string, wallet: string): Promise<ParsedBuy[]> {
    const tx = await chain.transaction(signature)
    if (tx === null) throw new UpstreamError(SOLANA_SERVICE, `${SOLANA_SERVICE} has no transaction ${signature}`)
    const stable = new Set<string>()
    for (const mint of mintsOf(tx)) {
      if (mint === settings.quoteMint || (await stablecoins.has(mint))) stable.add(mint)
    }
    return parseBuys(tx, wallet, (mint) => stable.has(mint))
  }

  async function readWallet(wallet: string, since: Date): Promise<WalletRead> {
    const list = await signatureLists.load(wallet, () => chain.signatures(wallet, settings.maxSignatures))
    const sinceSeconds = since.getTime() / MS_PER_SECOND
    const inWindow = list.filter((entry) => entry.err === null && (entry.blockTime ?? -1) >= sinceSeconds)
    // The list ends at the limit and still reaches into the window: older transactions in it were not read.
    const oldest = list.at(-1)
    const complete = !(list.length >= settings.maxSignatures && (oldest?.blockTime ?? 0) >= sinceSeconds)
    const buys = await Promise.all(
      inWindow.map((entry) =>
        transactionBuys.load(`${wallet}:${entry.signature}`, () => readTransaction(entry.signature, wallet)),
      ),
    )
    return { buys: buys.flat(), complete }
  }

  /** The first news about the token after the buy and within the window, as the buy shows it. */
  function firstNews(buy: ParsedBuy, items: readonly NewsItem[]): WalletBuy['news'] {
    const from = Date.parse(buy.at)
    const until = from + settings.newsWindowHours * MS_PER_HOUR
    const first = items
      .filter((item) => Date.parse(item.publishedAt) > from && Date.parse(item.publishedAt) <= until)
      .sort((a, b) => Date.parse(a.publishedAt) - Date.parse(b.publishedAt))[0]
    return first
      ? { id: first.id, title: first.title, source: first.source ?? '', publishedAt: first.publishedAt }
      : null
  }

  async function snapshotsOf(mints: readonly string[]): Promise<SnapshotMap> {
    try {
      return await deps.snapshots([WSOL_MINT, ...mints])
    } catch (error) {
      warn('token prices of the activity feed failed', error)
      return new Map()
    }
  }

  async function newsOf(mints: readonly string[], since: Date): Promise<Map<string, NewsItem[]>> {
    const read = await Promise.all(
      mints.map(async (mint): Promise<[string, NewsItem[]]> => {
        try {
          return [mint, await deps.newsAfter(mint, since)]
        } catch (error) {
          warn(`news of the activity feed failed for ${mint}`, error)
          return [mint, []]
        }
      }),
    )
    return new Map(read)
  }

  return {
    async activity(wallets, since) {
      const reads = await Promise.allSettled(wallets.map((wallet) => readWallet(wallet, since)))
      const unavailable: string[] = []
      const parsed: ParsedBuy[] = []
      reads.forEach((read, i) => {
        const wallet = wallets[i] ?? ''
        if (read.status === 'rejected') {
          if (read.reason instanceof RpcBusyError) throw read.reason
          warn(`the transactions of ${wallet} could not be read`, read.reason)
          unavailable.push(wallet)
          return
        }
        parsed.push(...read.value.buys)
        if (!read.value.complete) unavailable.push(wallet)
      })
      const asOf = deps.now().toISOString()
      if (parsed.length === 0) return { buys: [], unavailable, asOf }

      const mints = [...new Set(parsed.map((buy) => buy.mint))]
      const snapshots = await snapshotsOf(mints)
      const solPriceUsd = snapshots.get(WSOL_MINT)?.priceUsd ?? null
      const priced = parsed
        .map((buy) => ({ buy, amountUsd: amountUsdOf(buy, solPriceUsd) }))
        .filter(({ amountUsd }) => amountUsd !== null && amountUsd >= settings.minBuyUsd)
      if (priced.length === 0) return { buys: [], unavailable, asOf }
      const earliest = new Date(Math.min(...priced.map(({ buy }) => Date.parse(buy.at))))
      const news = await newsOf([...new Set(priced.map(({ buy }) => buy.mint))], earliest)

      const buys = priced
        .sort((a, b) => b.buy.at.localeCompare(a.buy.at))
        .map(({ buy, amountUsd }): WalletBuy => ({
          wallet: buy.wallet,
          signature: buy.signature,
          at: buy.at,
          mint: buy.mint,
          symbol: snapshots.get(buy.mint)?.symbol?.toUpperCase() ?? null,
          amountUsd,
          news: firstNews(buy, news.get(buy.mint) ?? []),
        }))
      return { buys, unavailable, asOf }
    },
  }
}
