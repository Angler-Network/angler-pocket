import { existsSync, readFileSync, readdirSync } from 'node:fs'

import type { AnglerNewsItem } from '../angler-schema'
import { manifestSchema, newsFileSchema, ohlcFileSchema, type Candle, type DemoToken } from './schema'

export type DemoDataset = {
  recordedAt: number
  tokens: DemoToken[]
  news: AnglerNewsItem[]
  candles: Map<string, Candle[]>
}

function readJson(path: string): unknown {
  return JSON.parse(readFileSync(path, 'utf8'))
}

function jsonFiles(dir: string): string[] {
  return existsSync(dir) ? readdirSync(dir).filter((name) => name.endsWith('.json')) : []
}

export function loadDataset(dir: string): DemoDataset {
  const manifest = manifestSchema.parse(readJson(`${dir}/manifest.json`))

  const news = new Map<number, AnglerNewsItem>()
  for (const name of jsonFiles(`${dir}/angler`)) {
    for (const item of newsFileSchema.parse(readJson(`${dir}/angler/${name}`)).items) news.set(item.id, item)
  }

  const candles = new Map<string, Candle[]>()
  for (const name of jsonFiles(`${dir}/coingecko`)) {
    const file = ohlcFileSchema.parse(readJson(`${dir}/coingecko/${name}`))
    candles.set(
      name.replace(/\.json$/, ''),
      [...file.candles].sort((a, b) => a[0] - b[0]),
    )
  }

  return { recordedAt: Date.parse(manifest.recordedAt), tokens: manifest.tokens, news: [...news.values()], candles }
}
