import { z } from 'zod'

import { MAX_COMPUTE_UNITS } from '../compute-ceiling'
import { SEC_HOSTS } from '../sec-hosts'
import { afterHours } from './after-hours'
import { angler } from './angler'
import { coingecko, PRO_HOST_PREFIX } from './coingecko'
import { demo, isDemo } from './demo'
import { firstPublication } from './first-publication'
import { gap } from './gap'
import { landing } from './landing'
import { marketData } from './market-data'
import { news } from './news'
import { parseEnv } from './parse'
import { portfolio } from './portfolio'
import { rateLimit } from './rate-limit'
import { sec } from './sec'
import { server } from './server'
import { smartWallets } from './smart-wallets'
import { solana } from './solana'
import { swap } from './swap'
import { upstream } from './upstream'

const MICRO_LAMPORTS_PER_LAMPORT = 1_000_000

const envSchema = z
  .object({
    ...server.shape,
    ...coingecko.shape,
    ...angler.shape,
    ...solana.shape,
    ...upstream.shape,
    ...portfolio.shape,
    ...rateLimit.shape,
    ...sec.shape,
    ...afterHours.shape,
    ...gap.shape,
    ...marketData.shape,
    ...landing.shape,
    ...news.shape,
    ...firstPublication.shape,
    ...smartWallets.shape,
    ...swap.shape,
    ...demo.shape,
  })
  .refine((env) => env.DEMO_MODE !== false || env.ANGLER_API_KEY !== undefined, {
    path: ['DEMO_MODE'],
    error: 'DEMO_MODE=false needs ANGLER_API_KEY',
  })
  // The cap on the priority fee must leave room for the floor at the biggest compute limit, or the cap and the floor disagree.
  .refine(
    (env) =>
      (env.SWAP_MIN_PRIORITY_MICROLAMPORTS * MAX_COMPUTE_UNITS) / MICRO_LAMPORTS_PER_LAMPORT <=
      env.SWAP_MAX_PRIORITY_LAMPORTS,
    {
      path: ['SWAP_MAX_PRIORITY_LAMPORTS'],
      error: 'SWAP_MAX_PRIORITY_LAMPORTS must cover SWAP_MIN_PRIORITY_MICROLAMPORTS at the compute unit ceiling',
    },
  )
  // The User-Agent of the SEC client carries a contact of ours: no host but the SEC gets it.
  .refine((env) => SEC_HOSTS.includes(new URL(env.SEC_BASE_URL).hostname), {
    path: ['SEC_BASE_URL'],
    error: 'SEC_BASE_URL must be a SEC host',
  })
  .refine((env) => isDemo(env) || env.SEC_USER_AGENT !== undefined, {
    path: ['SEC_USER_AGENT'],
    error: 'live mode needs SEC_USER_AGENT',
  })
  .refine((env) => isDemo(env) || env.COINGECKO_API_KEY !== undefined, {
    path: ['COINGECKO_API_KEY'],
    error: 'live mode needs COINGECKO_API_KEY',
  })
  .refine((env) => env.AFTER_HOURS_NOTE_REFERENCE_GAP_PCT <= env.AFTER_HOURS_MAX_REFERENCE_GAP_PCT, {
    path: ['AFTER_HOURS_NOTE_REFERENCE_GAP_PCT'],
    error: 'AFTER_HOURS_NOTE_REFERENCE_GAP_PCT must not be above AFTER_HOURS_MAX_REFERENCE_GAP_PCT',
  })
  // The pro key header is refused by the demo host and the reverse, so every call would answer 401.
  .refine(
    (env) => new URL(env.COINGECKO_BASE_URL).hostname.startsWith(PRO_HOST_PREFIX) === (env.COINGECKO_PLAN === 'pro'),
    {
      path: ['COINGECKO_PLAN'],
      error: 'COINGECKO_PLAN does not match the COINGECKO_BASE_URL host',
    },
  )
  .transform((env) => ({
    ...server.toConfig(env),
    ...coingecko.toConfig(env),
    ...angler.toConfig(env),
    ...solana.toConfig(env),
    ...upstream.toConfig(env),
    ...portfolio.toConfig(env),
    ...rateLimit.toConfig(env),
    ...sec.toConfig(env),
    ...afterHours.toConfig(env),
    ...gap.toConfig(env),
    ...marketData.toConfig(env),
    ...landing.toConfig(env),
    ...news.toConfig(env),
    ...firstPublication.toConfig(env),
    ...smartWallets.toConfig(env),
    ...swap.toConfig(env),
    ...demo.toConfig(env),
  }))

export type Config = z.output<typeof envSchema>

export function loadConfig(env: Record<string, string | undefined>): Config {
  return parseEnv(envSchema, env)
}
