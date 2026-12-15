import { solanaAddressSchema } from '@angler-pocket/shared'
import { z } from 'zod'

import { apiUrlSchema } from '../lib/api-url'

const envSchema = z.object({
  EXPO_PUBLIC_API_URL: apiUrlSchema,
  EXPO_PUBLIC_SAMPLE_WALLET: z.preprocess(
    (value) => (value === '' ? undefined : value),
    solanaAddressSchema.optional(),
  ),
})

// Expo inlines EXPO_PUBLIC_* at build time only when read as literal member expressions.
const parsed = envSchema.safeParse({
  EXPO_PUBLIC_API_URL: process.env.EXPO_PUBLIC_API_URL,
  EXPO_PUBLIC_SAMPLE_WALLET: process.env.EXPO_PUBLIC_SAMPLE_WALLET,
})
if (!parsed.success) {
  throw new Error(
    'EXPO_PUBLIC_API_URL is missing or not an http(s) URL, or EXPO_PUBLIC_SAMPLE_WALLET is not a Solana address; copy apps/mobile/.env.example to .env',
  )
}

// Android blocks cleartext HTTP outside debug builds, so a release build with an http backend would only fail on use.
if (process.env.NODE_ENV === 'production' && !parsed.data.EXPO_PUBLIC_API_URL.startsWith('https://')) {
  throw new Error('EXPO_PUBLIC_API_URL must be an https URL in a release build')
}

export const env = {
  apiUrl: parsed.data.EXPO_PUBLIC_API_URL.replace(/\/+$/, ''),
  sampleWallet: parsed.data.EXPO_PUBLIC_SAMPLE_WALLET,
} as const
