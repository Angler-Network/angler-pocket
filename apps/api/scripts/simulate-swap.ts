// Proves the swap route against mainnet without money: a real quote and a real unsigned transaction for a public
// wallet picked from Coingecko data, run through simulateTransaction (no signature check, fresh blockhash). Nothing is
// signed and nothing is sent. Run: pnpm --filter @angler-pocket/api simulate-swap
import { createLiveSources } from '../src/sources'
import { solanaAddressSchema, type SwapSide } from '@angler-pocket/shared'
import { z } from 'zod'

import { loadConfig } from '../src/config'
import { createSwapDeps } from '../src/routes/swap'
import { fetchJson } from '../src/upstream'

const STOCK_CATEGORY = 'xstocks-ecosystem'
const HOLDERS_PER_TOKEN = 20
const SYSTEM_PROGRAM = '11111111111111111111111111111111'
const LAMPORTS_FOR_FEES = 10_000_000
const BUY_USDC = '10'
const SELL_SHARE_OF_HOLDING = 0.0001
const LOG_TAIL = 3

const config = loadConfig(process.env)
if (config.coingecko.apiKey === undefined) throw new Error('COINGECKO_API_KEY is required')
const swap = createSwapDeps(config, createLiveSources(config))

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
  const envelope = await fetchJson({
    fetchImpl: fetch,
    service: 'solana-rpc',
    url: new URL(config.solanaRpcUrl),
    init: {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ jsonrpc: '2.0', id: 1, method, params }),
    },
    schema: z.object({ result: z.unknown().optional(), error: z.object({ message: z.string() }).optional() }),
    timeoutMs: config.rpcTimeoutMs,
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

/** The biggest holder of the token that is a plain wallet with SOL for fees. */
async function pickHolder(mint: string) {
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
      return { address: holder.address, amount: Number(holder.amount) }
    }
  }
  throw new Error(`no top holder of ${mint} is a wallet with SOL`)
}

async function simulate(label: string, side: SwapSide, mint: string, taker: string, amount: string) {
  const response = await swap({ taker, mint, side, amount })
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
        logs: z.array(z.string()).nullable(),
      }),
    }),
  )
  const { quote } = response
  console.log(`\n${label}`)
  console.log(`  taker      ${taker}`)
  console.log(`  spend      ${quote.spendAmount} of ${quote.spendMint}`)
  console.log(`  receive    ${quote.receiveAmount} of ${quote.receiveMint} (at least ${quote.minReceiveAmount})`)
  console.log(`  impact     ${quote.priceImpactPct.toFixed(4)}%   route ${quote.route.join(', ')}`)
  console.log(
    `  simulate   err=${JSON.stringify(simulation.value.err)} units=${simulation.value.unitsConsumed ?? 'n/a'}`,
  )
  for (const line of (simulation.value.logs ?? []).slice(-LOG_TAIL)) console.log(`             ${line}`)
  if (simulation.value.err !== null) process.exitCode = 1
}

const stock = await pickStock()
console.log(`stock ${stock.symbol} ${stock.mint} (Coingecko category ${STOCK_CATEGORY})`)

const usdcHolder = await pickHolder(config.swap.quoteMint)
await simulate('BUY: USDC for the stock', 'buy', stock.mint, usdcHolder.address, BUY_USDC)

const stockHolder = await pickHolder(stock.mint)
const sellAmount = (stockHolder.amount * SELL_SHARE_OF_HOLDING).toFixed(6)
await simulate('SELL: the stock for USDC', 'sell', stock.mint, stockHolder.address, sellAmount)
