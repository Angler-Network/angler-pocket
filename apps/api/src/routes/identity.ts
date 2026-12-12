import { APP_ICON_PATH, ASSET_LINKS_PATH } from '@angler-pocket/shared'
import { Hono } from 'hono'

import type { IdentityFiles } from '../identity/files'

const ICON_MAX_AGE_SECONDS = 24 * 60 * 60

/** The identity of the Android app: its icon, and the file that lets a wallet verify the app against this origin. */
export function identityRoutes(files: IdentityFiles) {
  const routes = new Hono()

  // A wallet follows no redirect for the links file, so it is served as it is, as JSON.
  routes.get(ASSET_LINKS_PATH, (c) => c.body(files.assetLinks, 200, { 'content-type': 'application/json' }))
  routes.get(APP_ICON_PATH, (c) =>
    c.body(files.icon, 200, {
      'content-type': 'image/png',
      'cache-control': `public, max-age=${ICON_MAX_AGE_SECONDS}`,
    }),
  )

  return routes
}
