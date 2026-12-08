import { solanaAddressSchema } from '@angler-pocket/shared'
import { z } from 'zod'

export const alertsStateSchema = z.object({
  enabled: z.boolean(),
  /** The wallet the background task polls for; it runs without the app, so the app saves it here. */
  wallet: solanaAddressSchema.nullable(),
  /** When the user turned alerts on. News published before this never alerts. */
  enabledAt: z.iso.datetime().nullable(),
  /** When the last poll started. The next poll asks from a little before it. */
  lastCheckedAt: z.iso.datetime().nullable(),
  /** The news ids that already alerted, newest first, so the overlap of two polls does not repeat them. */
  alertedIds: z.array(z.string()),
})
export type AlertsState = z.infer<typeof alertsStateSchema>

export const initialAlertsState: AlertsState = {
  enabled: false,
  wallet: null,
  enabledAt: null,
  lastCheckedAt: null,
  alertedIds: [],
}
