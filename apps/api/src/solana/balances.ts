import { z } from 'zod'

import { UpstreamError, type Fetch } from '../core/upstream'
import { LAMPORTS_PER_SOL, TOKEN_PROGRAM_IDS, WSOL_MINT } from './constants'
import { RPC_SERVICE, rpcEnvelopeSchema, rpcRequest } from './rpc'
import type { RawBalance } from '../core/token-types'

const lamportsSchema = z.object({ value: z.number().int().nonnegative() })

const tokenAccountsSchema = z.object({
  value: z.array(
    z.object({
      account: z.object({
        data: z.object({
          parsed: z.object({
            info: z.object({
              mint: z.string(),
              tokenAmount: z.object({ uiAmountString: z.string() }),
            }),
          }),
        }),
      }),
    }),
  ),
})

type RpcConfig = { url: string; timeoutMs: number }

export function createBalanceReader({ url, timeoutMs }: RpcConfig, fetchImpl: Fetch) {
  async function call<T>(method: string, params: unknown[], schema: z.ZodType<T>): Promise<T> {
    const envelope = await rpcRequest({ fetchImpl, url, timeoutMs, method, params, schema: rpcEnvelopeSchema })
    if (envelope.error)
      throw new UpstreamError(RPC_SERVICE, `${RPC_SERVICE} error on ${method}: ${envelope.error.message}`)
    const parsed = schema.safeParse(envelope.result)
    if (!parsed.success) throw new UpstreamError(RPC_SERVICE, `${RPC_SERVICE} ${method} result failed validation`)
    return parsed.data
  }

  async function tokenBalances(wallet: string, programId: string): Promise<RawBalance[]> {
    const { value } = await call(
      'getTokenAccountsByOwner',
      [wallet, { programId }, { encoding: 'jsonParsed' }],
      tokenAccountsSchema,
    )
    return value.map(({ account }) => ({
      mint: account.data.parsed.info.mint,
      amount: Number(account.data.parsed.info.tokenAmount.uiAmountString),
    }))
  }

  return {
    async read(wallet: string): Promise<RawBalance[]> {
      const [lamports, ...tokens] = await Promise.all([
        call('getBalance', [wallet], lamportsSchema),
        ...TOKEN_PROGRAM_IDS.map((programId) => tokenBalances(wallet, programId)),
      ])
      return [{ mint: WSOL_MINT, amount: lamports.value / LAMPORTS_PER_SOL }, ...tokens.flat()]
    },
  }
}

export type BalanceReader = ReturnType<typeof createBalanceReader>
