import { z } from 'zod'

const schema = z.object({
  apiUrl: z.url(),
})

// Expo inlines EXPO_PUBLIC_* at build time only when read as literal member expressions.
export const config = schema.parse({
  apiUrl: process.env.EXPO_PUBLIC_API_URL,
})

export type AppConfig = z.infer<typeof schema>
