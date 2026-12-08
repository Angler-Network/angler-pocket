import { z } from 'zod'

const API_RPC_PATH = '/rpc'

const envSchema = z.object({
  EXPO_PUBLIC_API_URL: z.httpUrl(),
})

// Expo inlines EXPO_PUBLIC_* at build time only when read as literal member expressions.
const parsed = envSchema.safeParse({
  EXPO_PUBLIC_API_URL: process.env.EXPO_PUBLIC_API_URL,
})
if (!parsed.success) {
  throw new Error('EXPO_PUBLIC_API_URL is missing or not an http(s) URL; copy apps/mobile/.env.example to .env')
}

const apiUrl = parsed.data.EXPO_PUBLIC_API_URL.replace(/\/+$/, '')

export const config = {
  apiUrl,
  rpcUrl: `${apiUrl}${API_RPC_PATH}`,
} as const

export type AppConfig = typeof config

export const app = {
  domain: 'anglerpocket',
  name: 'Angler Pocket',
} as const

export const links = {
  coingecko: 'https://www.coingecko.com/en/api?utm_source=angler-pocket&utm_medium=referral',
} as const
