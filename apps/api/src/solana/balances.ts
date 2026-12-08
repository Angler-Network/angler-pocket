import { z } from 'zod'

import { fetchJson, UpstreamError, type Fetch } from '../upstream'
import { LAMPORTS_PER_SOL, TOKEN_PROGRAM_IDS, WSOL_MINT } from './constants'
import type { RawBalance } from '../portfolio/types'

const SERVICE = 'solana-rpc'

const rpcEnvelope = z.object({
  result: z.unknown().optional(),
  error: z.object({ message: z.string() }).optional(),
})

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
    const envelope = await fetchJson({
      fetchImpl,
      service: SERVICE,
      url: new URL(url),
      init: {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ jsonrpc: '2.0', id: 1, method, params }),
      },
      schema: rpcEnvelope,
      timeoutMs,
    })
    if (envelope.error) throw new UpstreamError(SERVICE, `${SERVICE} error on ${method}: ${envelope.error.message}`)
    const parsed = schema.safeParse(envelope.result)
    if (!parsed.success) throw new UpstreamError(SERVICE, `${SERVICE} ${method} result failed validation`)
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
