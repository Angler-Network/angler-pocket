import { z } from 'zod'

const optionalSecret = z
  .string()
  .trim()
  .transform((value) => (value === '' ? undefined : value))
  .optional()

const envSchema = z.object({
  PORT: z.coerce.number().int().positive(),
  COINGECKO_BASE_URL: z.url(),
  COINGECKO_API_KEY: optionalSecret,
  COINGECKO_KEY_HEADER: z.enum(['x-cg-demo-api-key', 'x-cg-pro-api-key']),
  ANGLER_BASE_URL: z.url(),
  ANGLER_API_KEY: optionalSecret,
  SOLANA_RPC_URL: z.url(),
  CACHE_TTL_SECONDS: z.coerce.number().int().positive(),
  DEMO_MODE: z.stringbool().optional(),
})

export type Config = {
  port: number
  coingecko: { baseUrl: string; apiKey: string | undefined; keyHeader: string }
  angler: { baseUrl: string; apiKey: string | undefined }
  solanaRpcUrl: string
  cacheTtlSeconds: number
  demo: boolean
}

export function loadConfig(env: Record<string, string | undefined>): Config {
  const parsed = envSchema.safeParse(env)
  if (!parsed.success) {
    const fields = parsed.error.issues.map((issue) => issue.path.join('.')).join(', ')
    throw new Error(`invalid environment: ${fields}`)
  }
  const e = parsed.data
  return {
    port: e.PORT,
    coingecko: { baseUrl: e.COINGECKO_BASE_URL, apiKey: e.COINGECKO_API_KEY, keyHeader: e.COINGECKO_KEY_HEADER },
    angler: { baseUrl: e.ANGLER_BASE_URL, apiKey: e.ANGLER_API_KEY },
    solanaRpcUrl: e.SOLANA_RPC_URL,
    cacheTtlSeconds: e.CACHE_TTL_SECONDS,
    demo: e.DEMO_MODE ?? e.ANGLER_API_KEY === undefined,
  }
}
