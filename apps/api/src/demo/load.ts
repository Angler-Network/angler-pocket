import { existsSync, readFileSync, readdirSync } from 'node:fs'

import type { OhlcvTimeframe } from '@angler-pocket/shared'

import type { AnglerNewsItem } from '../news/angler-schema'
import type { TokenSnapshot } from '../portfolio/types'
import {
  manifestSchema,
  newsFileSchema,
  ohlcvFileSchema,
  snapshotsFileSchema,
  walletFileSchema,
  type DemoToken,
  type DemoWallet,
  type OhlcvSeries,
} from './schema'

export type DemoDataset = {
  recordedAt: number
  tokens: DemoToken[]
  news: AnglerNewsItem[]
  /** By mint, then by timeframe. Candle times are in seconds. */
  candles: Map<string, Map<OhlcvTimeframe, OhlcvSeries>>
  snapshots: Map<string, TokenSnapshot>
  wallet: DemoWallet | null
}

function readJson(path: string): unknown {
  return JSON.parse(readFileSync(path, 'utf8'))
}

function jsonFiles(dir: string): string[] {
  return existsSync(dir) ? readdirSync(dir).filter((name) => name.endsWith('.json')) : []
}

function loadCandles(dir: string): DemoDataset['candles'] {
  const candles: DemoDataset['candles'] = new Map()
  for (const name of jsonFiles(`${dir}/ohlcv`)) {
    const file = ohlcvFileSchema.parse(readJson(`${dir}/ohlcv/${name}`))
    const byTimeframe = new Map<OhlcvTimeframe, OhlcvSeries>()
    for (const [timeframe, series] of Object.entries(file)) {
      byTimeframe.set(timeframe as OhlcvTimeframe, {
        fetchedAt: Date.parse(series.fetchedAt),
        candles: [...series.candles].sort((a, b) => a[0] - b[0]),
      })
    }
    candles.set(name.replace(/\.json$/, ''), byTimeframe)
  }
  return candles
}

function loadSnapshots(dir: string): DemoDataset['snapshots'] {
  const path = `${dir}/portfolio/snapshots.json`
  if (!existsSync(path)) return new Map()
  const { snapshots } = snapshotsFileSchema.parse(readJson(path))
  return new Map(snapshots.map((snapshot) => [snapshot.mint, snapshot]))
}

/** The recorded wallet is served for every wallet, so a mint without a price or a chart is a broken recording. */
function assertWalletIsServable(data: DemoDataset): void {
  for (const { mint } of data.wallet?.balances ?? []) {
    if (!data.snapshots.has(mint)) throw new Error(`demo fixtures: wallet mint ${mint} has no snapshot`)
    const series = [...(data.candles.get(mint)?.values() ?? [])]
    if (!series.some((entry) => entry.candles.length > 0))
      throw new Error(`demo fixtures: wallet mint ${mint} has no candles`)
  }
}

export function loadDataset(dir: string): DemoDataset {
  const manifest = manifestSchema.parse(readJson(`${dir}/manifest.json`))

  const news = new Map<number, AnglerNewsItem>()
  for (const name of jsonFiles(`${dir}/angler`)) {
    for (const item of newsFileSchema.parse(readJson(`${dir}/angler/${name}`)).items) news.set(item.id, item)
  }

  const walletPath = `${dir}/portfolio/wallet.json`
  const data: DemoDataset = {
    recordedAt: Date.parse(manifest.recordedAt),
    tokens: manifest.tokens,
    news: [...news.values()],
    candles: loadCandles(dir),
    snapshots: loadSnapshots(dir),
    wallet: existsSync(walletPath) ? walletFileSchema.parse(readJson(walletPath)) : null,
  }
  assertWalletIsServable(data)
  return data
}
