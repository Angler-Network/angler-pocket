import { writeFileSync } from 'node:fs'

import { createCoingeckoClient } from '../../src/coingecko/client'
import { loadConfig } from '../../src/core/config'
import { readTokenizedCoins } from '../../src/ticker-map/service'
import { pickTickerSamples } from './picks/pick-ticker-samples'

const SAMPLES_FILE = new URL('../../test-support/samples/ticker-map/coingecko-samples.json', import.meta.url)

const config = loadConfig(process.env)
if (config.coingecko.apiKey === undefined) throw new Error('COINGECKO_API_KEY is required')
const client = createCoingeckoClient(config, fetch)

const [coins, mints] = await Promise.all([readTokenizedCoins(client), client.solanaMints()])
const samples = pickTickerSamples(coins, mints)
writeFileSync(SAMPLES_FILE, `${JSON.stringify(samples, null, 2)}\n`)
console.log(`${samples.length} samples of ${coins.length} coins written to ${SAMPLES_FILE.pathname}`)
