import { solanaAddressSchema } from '@angler-pocket/shared'
import { z } from 'zod'

export const alertsStateSchema = z.object({
  enabled: z.boolean(),
  /** The wallet the background task polls for; it runs without the app, so the app saves it here. */
  wallet: solanaAddressSchema.nullable(),
  /** News published after this time has not been alerted yet. */
  lastCheckedAt: z.iso.datetime().nullable(),
})
export type AlertsState = z.infer<typeof alertsStateSchema>

export const initialAlertsState: AlertsState = { enabled: false, wallet: null, lastCheckedAt: null }
