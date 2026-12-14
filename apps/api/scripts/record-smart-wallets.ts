import { loadConfig } from '../src/config'
import { recordSmartWallets } from './recording/smart-wallets'
import { retryingFetch } from './recording/retry'

// Needs no key and no closed market: the track records come from the Movers API (MOVERS_BASE_URL). record-fixtures records
// them as well, in the same run.
const config = loadConfig(process.env)
const count = await recordSmartWallets(config, retryingFetch(config.upstreamTimeoutMs))
console.log(`recorded the track records of ${count} wallets from ${config.smartWallets.moversBaseUrl}`)
