import {
  SMART_WALLETS_FOLLOW_MAX,
  solanaAddressSchema,
  type SmartWallets,
  type WalletActivity,
} from '@angler-pocket/shared'
import { Hono } from 'hono'
import { z } from 'zod'

import type { Config } from '../config'
import { RpcBusyError } from '../smart-wallets/limiter'
import type { SmartWalletsDeps } from '../smart-wallets/create-deps'
import { upstreamErrors } from './errors'

const MS_PER_HOUR = 3_600_000
const BUSY_RETRY_SECONDS = '5'

export function smartWalletsRoutes({ smartWallets }: Pick<Config, 'smartWallets'>, deps: SmartWalletsDeps) {
  const walletsSchema = z
    .string()
    .transform((value) => [...new Set(value.split(',').map((wallet) => wallet.trim()))])
    .pipe(z.array(solanaAddressSchema).min(1).max(SMART_WALLETS_FOLLOW_MAX))
  // A time older than the lookback is cut to it, so a phone that was off for days asks for the longest window and
  // catches up, instead of failing every poll with the same stale time.
  const sinceSchema = z.iso
    .datetime({ offset: true })
    .transform((value) => new Date(value))
    .transform(
      (since) => new Date(Math.max(since.getTime(), deps.now().getTime() - smartWallets.lookbackHours * MS_PER_HOUR)),
    )
  const routes = new Hono()

  routes.onError((error, c) => {
    if (error instanceof RpcBusyError) {
      c.header('retry-after', BUSY_RETRY_SECONDS)
      return c.json({ error: 'busy' }, 503)
    }
    return upstreamErrors(error, c)
  })

  routes.get('/smart-wallets', async (c) => c.json<SmartWallets>(await deps.trackRecord.get()))

  routes.get('/smart-wallets/activity', async (c) => {
    const query = z.object({ wallets: walletsSchema, since: sinceSchema }).safeParse(c.req.query())
    if (!query.success) return c.json({ error: 'invalid_query' }, 400)
    return c.json<WalletActivity>(await deps.activity.activity(query.data.wallets, query.data.since))
  })

  return routes
}
