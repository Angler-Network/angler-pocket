import { existsSync, readFileSync, readdirSync } from 'node:fs'

import type { AnglerNewsItem } from '../news/angler-schema'
import type { TokenSnapshot } from '../portfolio/types'
import {
  manifestSchema,
  newsFileSchema,
  ohlcvFileSchema,
  snapshotsFileSchema,
  walletFileSchema,
  type Candle,
  type DemoToken,
  type DemoWallet,
} from './schema'

export type DemoDataset = {
  recordedAt: number
  tokens: DemoToken[]
  news: AnglerNewsItem[]
  /** By mint, then by the `days` of the recorded series. Candle times are in ms. */
  candles: Map<string, Map<number, Candle[]>>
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
    const byDays = new Map(
      Object.entries(file).map(([days, rows]) => [Number(days), [...rows].sort((a, b) => a[0] - b[0])]),
    )
    candles.set(name.replace(/\.json$/, ''), byDays)
  }
  return candles
}

function loadSnapshots(dir: string): DemoDataset['snapshots'] {
  const path = `${dir}/portfolio/snapshots.json`
  if (!existsSync(path)) return new Map()
  const { snapshots } = snapshotsFileSchema.parse(readJson(path))
  return new Map(snapshots.map((snapshot) => [snapshot.mint, { ...snapshot, reserveUsd: null, topPoolAddress: null }]))
}

export function loadDataset(dir: string): DemoDataset {
  const manifest = manifestSchema.parse(readJson(`${dir}/manifest.json`))

  const news = new Map<number, AnglerNewsItem>()
  for (const name of jsonFiles(`${dir}/angler`)) {
    for (const item of newsFileSchema.parse(readJson(`${dir}/angler/${name}`)).items) news.set(item.id, item)
  }

  const walletPath = `${dir}/portfolio/wallet.json`
  return {
    recordedAt: Date.parse(manifest.recordedAt),
    tokens: manifest.tokens,
    news: [...news.values()],
    candles: loadCandles(dir),
    snapshots: loadSnapshots(dir),
    wallet: existsSync(walletPath) ? walletFileSchema.parse(readJson(walletPath)) : null,
  }
}
