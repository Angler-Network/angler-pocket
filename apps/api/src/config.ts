import { z } from 'zod'

const MAX_PORT = 65_535

const COINGECKO_KEY_HEADERS = {
  demo: 'x-cg-demo-api-key',
  pro: 'x-cg-pro-api-key',
} as const

const blankToUndefined = (value: unknown) => (typeof value === 'string' && value.trim() === '' ? undefined : value)

const optionalSecret = z.preprocess(blankToUndefined, z.string().trim().optional())

const envSchema = z
  .object({
    PORT: z
      .string()
      .regex(/^\d+$/, 'decimal digits only')
      .transform(Number)
      .pipe(z.number().int().min(1).max(MAX_PORT)),
    COINGECKO_BASE_URL: z.httpUrl(),
    COINGECKO_PLAN: z.enum(['demo', 'pro']),
    COINGECKO_API_KEY: optionalSecret,
    ANGLER_BASE_URL: z.httpUrl(),
    ANGLER_API_KEY: optionalSecret,
    SOLANA_RPC_URL: z.httpUrl(),
    CACHE_TTL_SECONDS: z.coerce.number().int().positive(),
    DEMO_MODE: z.preprocess(blankToUndefined, z.stringbool().optional()),
  })
  .refine((env) => env.DEMO_MODE !== false || env.ANGLER_API_KEY !== undefined, {
    path: ['DEMO_MODE'],
    error: 'DEMO_MODE=false needs ANGLER_API_KEY',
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
    const fields = [...new Set(parsed.error.issues.map((issue) => issue.path.join('.')))].join(', ')
    throw new Error(`invalid environment: ${fields}`)
  }
  const e = parsed.data
  return {
    port: e.PORT,
    coingecko: {
      baseUrl: e.COINGECKO_BASE_URL,
      apiKey: e.COINGECKO_API_KEY,
      keyHeader: COINGECKO_KEY_HEADERS[e.COINGECKO_PLAN],
    },
    angler: { baseUrl: e.ANGLER_BASE_URL, apiKey: e.ANGLER_API_KEY },
    solanaRpcUrl: e.SOLANA_RPC_URL,
    cacheTtlSeconds: e.CACHE_TTL_SECONDS,
    demo: e.DEMO_MODE ?? e.ANGLER_API_KEY === undefined,
  }
}
