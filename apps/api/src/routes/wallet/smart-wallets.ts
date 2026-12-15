import {
  SMART_WALLETS_FOLLOW_MAX,
  solanaAddressSchema,
  type SmartWallets,
  type WalletActivity,
} from '@angler-pocket/shared'
import { Hono } from 'hono'
import { z } from 'zod'

import type { Config } from '../../core/config'
import { RpcBusyError } from '../../smart-wallets/limiter'
import type { SmartWalletsDeps } from '../../wiring/smart-wallets'
import { upstreamErrors } from '../errors'
import { busyErrors, csvList } from '../request'
import { MS_PER_HOUR } from '../../core/time'

export function smartWalletsRoutes({ smartWallets }: Pick<Config, 'smartWallets'>, deps: SmartWalletsDeps) {
  const walletsSchema = csvList(solanaAddressSchema, SMART_WALLETS_FOLLOW_MAX, { unique: true })
  // A time older than the lookback is cut to it, so a phone that was off for days asks for the longest window and
  // catches up, instead of failing every poll with the same stale time.
  const sinceSchema = z.iso
    .datetime({ offset: true })
    .transform((value) => new Date(value))
    .transform(
      (since) => new Date(Math.max(since.getTime(), deps.now().getTime() - smartWallets.lookbackHours * MS_PER_HOUR)),
    )
  const routes = new Hono()

  routes.onError(busyErrors((error) => error instanceof RpcBusyError, upstreamErrors))

  routes.get('/smart-wallets', async (c) => c.json<SmartWallets>(await deps.trackRecord.get()))

  routes.get('/smart-wallets/activity', async (c) => {
    const query = z.object({ wallets: walletsSchema, since: sinceSchema }).safeParse(c.req.query())
    if (!query.success) return c.json({ error: 'invalid_query' }, 400)
    return c.json<WalletActivity>(await deps.activity.activity(query.data.wallets, query.data.since))
  })

  return routes
}
