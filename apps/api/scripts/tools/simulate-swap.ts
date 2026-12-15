// Proves the swap route against mainnet without money: a real quote and a real unsigned transaction for a public
// wallet picked from Coingecko data, run through simulateTransaction (no signature check, fresh blockhash). Nothing is
// signed and nothing is sent. The transaction is the final one, with its limits and priority fee. Run: pnpm --filter @angler-pocket/api simulate-swap
import { createLiveSources } from '../../src/wiring/live-sources'
import { solanaAddressSchema, type SwapResponse, type SwapSide } from '@angler-pocket/shared'
import { z } from 'zod'

import { loadConfig } from '../../src/core/config'
import { createCoingeckoMarket } from '../../src/coingecko'
import { createSwapDeps } from '../../src/routes/wallet/swap'
import { rpcEnvelopeSchema, rpcRequest } from '../../src/solana/rpc'
import { createLiveStockGuard } from '../../src/stock-guard/guard'
import { SwapRefused } from '../../src/swap/refused'
import { limitsOf } from '../../src/swap/wallet-transaction'
import { fetchJson } from '../../src/core/upstream'

const STOCK_CATEGORY = 'xstocks-ecosystem'
const HOLDERS_PER_TOKEN = 20
const SYSTEM_PROGRAM = '11111111111111111111111111111111'
const LAMPORTS_FOR_FEES = 10_000_000
const BUY_USDC = '10'
const SELL_SHARE_OF_HOLDING = 0.0001
const LOG_TAIL = 3
const MICRO_LAMPORTS_PER_LAMPORT = 1_000_000

type Holder = { address: string; amount: number }

const config = loadConfig(process.env)
if (config.coingecko.apiKey === undefined) throw new Error('COINGECKO_API_KEY is required')
const sources = createLiveSources(config)
const swap = createSwapDeps(
  config,
  sources,
  createLiveStockGuard(config, createCoingeckoMarket(config), sources.reference.prices),
)

async function coingecko<T>(path: string, schema: z.ZodType<T>): Promise<T> {
  return fetchJson({
    fetchImpl: fetch,
    service: 'coingecko',
    url: new URL(`${config.coingecko.baseUrl}${path}`),
    init: { headers: { [config.coingecko.keyHeader]: config.coingecko.apiKey ?? '' } },
    schema,
    timeoutMs: config.upstreamTimeoutMs,
  })
}

async function rpc<T>(method: string, params: unknown[], schema: z.ZodType<T>): Promise<T> {
  const envelope = await rpcRequest({
    fetchImpl: fetch,
    url: config.solanaRpcUrl,
    timeoutMs: config.rpcTimeoutMs,
    method,
    params,
    schema: rpcEnvelopeSchema,
  })
  if (envelope.error) throw new Error(`${method}: ${envelope.error.message}`)
  return schema.parse(envelope.result)
}

/** The first stock of the category, by market cap, that has a Solana mint. */
async function pickStock() {
  const markets = await coingecko(
    `/coins/markets?vs_currency=usd&category=${STOCK_CATEGORY}&order=market_cap_desc&per_page=10`,
    z.array(z.object({ id: z.string(), symbol: z.string() })),
  )
  for (const market of markets) {
    const coin = await coingecko(
      `/coins/${market.id}?localization=false&tickers=false&market_data=false&community_data=false&developer_data=false`,
      z.object({ platforms: z.record(z.string(), z.string().nullable()) }),
    )
    const mint = solanaAddressSchema.safeParse(coin.platforms.solana)
    if (mint.success) return { symbol: market.symbol, mint: mint.data }
  }
  throw new Error(`no coin of ${STOCK_CATEGORY} has a Solana mint`)
}

/** The top holders of the token that are plain wallets with SOL for fees, the biggest first, one account read at a time. */
async function* holders(mint: string) {
  const { data } = await coingecko(
    `/onchain/networks/solana/tokens/${mint}/top_holders?holders=${HOLDERS_PER_TOKEN}`,
    z.object({
      data: z.object({
        attributes: z.object({ holders: z.array(z.object({ address: z.string(), amount: z.string() })) }),
      }),
    }),
  )
  for (const holder of data.attributes.holders) {
    const account = await rpc(
      'getAccountInfo',
      [holder.address, { encoding: 'base64' }],
      z.object({ value: z.object({ owner: z.string(), lamports: z.number() }).nullable() }),
    )
    if (account.value?.owner === SYSTEM_PROGRAM && account.value.lamports >= LAMPORTS_FOR_FEES) {
      yield { address: holder.address, amount: Number(holder.amount) }
    }
  }
}

/**
 * The final transaction for the first wallet that the router will build one for. Jupiter reads the balance of the associated
 * token account, so a holder whose tokens sit in another account is refused with "insufficient funds" and skipped.
 */
async function simulate(
  label: string,
  side: SwapSide,
  mint: string,
  candidates: AsyncIterable<Holder>,
  amountOf: (holder: Holder) => string,
) {
  console.log(`\n${label}`)
  let response: SwapResponse | null = null
  let taker = ''
  for await (const candidate of candidates) {
    taker = candidate.address
    try {
      response = await swap({ taker, mint, side, amount: amountOf(candidate) })
      break
    } catch (error) {
      if (!(error instanceof SwapRefused) || error.code !== 'insufficient_funds') throw error
      console.log(`  skipped    ${taker} (insufficient funds in its associated token account)`)
    }
  }
  if (response?.transaction == null) throw new Error('no top holder could be swapped for')
  const simulation = await rpc(
    'simulateTransaction',
    [
      response.transaction,
      { encoding: 'base64', sigVerify: false, replaceRecentBlockhash: true, commitment: 'confirmed' },
    ],
    z.object({
      value: z.object({
        err: z.unknown(),
        unitsConsumed: z.number().optional(),
        loadedAccountsDataSize: z.number().optional(),
        logs: z.array(z.string()).nullable(),
      }),
    }),
  )
  const { quote } = response
  // The transaction is the one the wallet is given: with the limits and the fee that the backend set from its own simulation.
  const limits = limitsOf(response.transaction)
  const feeLamports = ((limits.unitLimit ?? 0) * (limits.microLamports ?? 0)) / MICRO_LAMPORTS_PER_LAMPORT
  console.log(`  taker      ${taker}`)
  console.log(`  spend      ${quote.spendAmount} of ${quote.spendMint}`)
  console.log(`  receive    ${quote.receiveAmount} of ${quote.receiveMint} (at least ${quote.minReceiveAmount})`)
  console.log(`  impact     ${quote.priceImpactPct?.toFixed(4) ?? 'n/a'}%   route ${quote.route.join(', ')}`)
  console.log(
    `  simulate   err=${JSON.stringify(simulation.value.err)} units=${simulation.value.unitsConsumed ?? 'n/a'} of ${limits.unitLimit ?? 'no limit'}`,
  )
  console.log(
    `  data       ${simulation.value.loadedAccountsDataSize ?? 'n/a'} bytes loaded of ${limits.loadedBytes ?? 'no limit'}`,
  )
  console.log(`  priority   ${limits.microLamports ?? 'none'} micro-lamports a unit, at most ${feeLamports} lamports`)
  for (const line of (simulation.value.logs ?? []).slice(-LOG_TAIL)) console.log(`             ${line}`)
  if (simulation.value.err !== null) process.exitCode = 1
}

const stock = await pickStock()
console.log(`stock ${stock.symbol} ${stock.mint} (Coingecko category ${STOCK_CATEGORY})`)

await simulate('BUY: USDC for the stock', 'buy', stock.mint, holders(config.swap.quoteMint), () => BUY_USDC)
await simulate('SELL: the stock for USDC', 'sell', stock.mint, holders(stock.mint), (holder) =>
  (holder.amount * SELL_SHARE_OF_HOLDING).toFixed(6),
)
