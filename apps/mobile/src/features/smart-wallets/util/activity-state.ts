import { solanaAddressSchema } from '@angler-pocket/shared'
import { z } from 'zod'

export const activityStateSchema = z.object({
  /** Per followed wallet: the instant that its transactions were last read up to. */
  sinceByWallet: z.record(solanaAddressSchema, z.iso.datetime()),
  /** The keys of the buys and the news that the user was told about, newest first. */
  notified: z.array(z.string()),
})
export type ActivityState = z.infer<typeof activityStateSchema>

export const initialActivityState: ActivityState = { sinceByWallet: {}, notified: [] }

/** The saved state; nothing saved, or data that is not valid, reads as the initial one. */
export function parseActivityState(raw: string | null): ActivityState {
  if (raw === null) return initialActivityState
  try {
    const parsed = activityStateSchema.safeParse(JSON.parse(raw))
    return parsed.success ? parsed.data : initialActivityState
  } catch {
    return initialActivityState
  }
}
