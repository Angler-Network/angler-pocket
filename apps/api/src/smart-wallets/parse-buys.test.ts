import { describe, expect, it } from 'vitest'

import { WSOL_MINT } from '../solana/constants'
import { address } from '../../test-support/helpers'
import { amountUsdOf, parseBuys, rpcTransactionSchema, type ParsedBuy, type RpcTransaction } from './parse-buys'

const WALLET = address(1)
const OTHER = address(2)
const USDC = address(3)
const TOKEN = address(4)
const OTHER_TOKEN = address(5)
const BLOCK_TIME = 1_765_000_000
const FEE = 5000
function only(buys: ParsedBuy[]): ParsedBuy {
  const [buy] = buys
  if (buy === undefined || buys.length !== 1) throw new Error(`expected one buy, got ${buys.length}`)
  return buy
}

const isStable = (mint: string) => mint === USDC

type Balance = { mint: string; owner?: string; amount: number; decimals?: number }

function balance({ mint, owner = WALLET, amount, decimals = 6 }: Balance, accountIndex: number) {
  return { accountIndex, mint, owner, uiTokenAmount: { amount: String(amount * 10 ** decimals), decimals } }
}

/** A `getTransaction` answer; the wallet pays the fee and is the first account. */
function transaction(opts: {
  pre?: Balance[]
  post?: Balance[]
  lamports?: [pre: number, post: number]
  err?: unknown
}): RpcTransaction {
  const [pre, post] = opts.lamports ?? [10_000_000_000, 10_000_000_000 - FEE]
  return rpcTransactionSchema.parse({
    blockTime: BLOCK_TIME,
    transaction: { signatures: ['sig1'], message: { accountKeys: [{ pubkey: WALLET }, { pubkey: OTHER }] } },
    meta: {
      err: opts.err ?? null,
      fee: FEE,
      preBalances: [pre, 1],
      postBalances: [post, 1],
      preTokenBalances: (opts.pre ?? []).map(balance),
      postTokenBalances: (opts.post ?? []).map(balance),
    },
  })
}

describe('parseBuys', () => {
  it('finds a buy paid in a stablecoin', () => {
    const tx = transaction({
      pre: [{ mint: USDC, amount: 500 }],
      post: [
        { mint: USDC, amount: 400 },
        { mint: TOKEN, amount: 25 },
      ],
    })
    const buy = only(parseBuys(tx, WALLET, isStable))
    expect(buy).toMatchObject({
      wallet: WALLET,
      signature: 'sig1',
      at: new Date(BLOCK_TIME * 1000).toISOString(),
      mint: TOKEN,
      paidStableUsd: 100,
      paidSol: 0,
    })
    expect(amountUsdOf(buy, null)).toBe(100)
  })

  it('finds a buy paid in SOL and leaves the fee out of the price', () => {
    const oneSol = 1_000_000_000
    const tx = transaction({ post: [{ mint: TOKEN, amount: 9 }], lamports: [5 * oneSol, 4 * oneSol - FEE] })
    const buy = only(parseBuys(tx, WALLET, isStable))
    expect(buy.paidSol).toBeCloseTo(1, 9)
    expect(amountUsdOf(buy, 150)).toBeCloseTo(150, 6)
    expect(amountUsdOf(buy, null)).toBeNull()
  })

  it('counts wrapped SOL that the wallet spent as SOL, and never as the bought token', () => {
    const tx = transaction({
      pre: [{ mint: WSOL_MINT, amount: 2, decimals: 9 }],
      post: [
        { mint: WSOL_MINT, amount: 0.5, decimals: 9 },
        { mint: TOKEN, amount: 3 },
      ],
    })
    const buys = parseBuys(tx, WALLET, isStable)
    expect(buys.map((buy) => buy.mint)).toEqual([TOKEN])
    expect(buys[0]?.paidSol).toBeCloseTo(1.5, 9)
  })

  it('ignores a sell: the wallet gave a token and got a stablecoin', () => {
    const tx = transaction({
      pre: [{ mint: TOKEN, amount: 25 }],
      post: [
        { mint: TOKEN, amount: 0 },
        { mint: USDC, amount: 100 },
      ],
    })
    expect(parseBuys(tx, WALLET, isStable)).toEqual([])
  })

  it('ignores a transfer in: the token grew and the wallet gave nothing but the fee', () => {
    expect(parseBuys(transaction({ post: [{ mint: TOKEN, amount: 25 }] }), WALLET, isStable)).toEqual([])
  })

  it('ignores a failed transaction and the balances of other owners', () => {
    const paid = {
      pre: [{ mint: USDC, amount: 500 }],
      post: [
        { mint: USDC, amount: 400 },
        { mint: TOKEN, amount: 25 },
      ],
    }
    expect(parseBuys(transaction({ ...paid, err: { InstructionError: [0, 'Custom'] } }), WALLET, isStable)).toEqual([])
    expect(parseBuys(transaction(paid), OTHER, isStable)).toEqual([])
  })

  it('gives no price to a payment that bought two tokens: it cannot be split', () => {
    const tx = transaction({
      pre: [{ mint: USDC, amount: 500 }],
      post: [
        { mint: USDC, amount: 400 },
        { mint: TOKEN, amount: 25 },
        { mint: OTHER_TOKEN, amount: 1 },
      ],
    })
    const buys = parseBuys(tx, WALLET, isStable)
    expect(buys).toHaveLength(2)
    expect(buys.map((buy) => amountUsdOf(buy, 150))).toEqual([null, null])
  })
})
