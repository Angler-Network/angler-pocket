import { readdirSync, readFileSync } from 'node:fs'
import { extname } from 'node:path'
import { fileURLToPath } from 'node:url'

import type { MiddlewareHandler } from 'hono'

import type { Config } from '../config'
import type { LandingMarket } from './market'
import { renderPage } from './page'
import type { LatestApk } from './release'

const LANDING_DIR = new URL('../../public/landing/', import.meta.url)
const TYPES: Record<string, string> = {
  '.png': 'image/png',
  '.webp': 'image/webp',
  '.svg': 'image/svg+xml',
  '.woff2': 'font/woff2',
  '.js': 'text/javascript; charset=utf-8',
}
// The page names its release, so it is kept briefly; the assets never change under one name within a deploy.
const PAGE_CACHE = 'public, max-age=300'
const ASSET_CACHE = 'public, max-age=86400'
const FOUND = 302

type Asset = { body: Uint8Array<ArrayBuffer>; type: string }

function loadAssets(dir: URL): Map<string, Asset> {
  const assets = new Map<string, Asset>()
  for (const name of readdirSync(fileURLToPath(dir))) {
    const type = TYPES[extname(name)]
    if (type !== undefined)
      assets.set(name, { body: new Uint8Array(readFileSync(fileURLToPath(new URL(name, dir)))), type })
  }
  return assets
}

/**
 * The one-page site of the app, for requests to the landing host only: `/` is the page, `/download` redirects to the
 * phone APK of the latest release, `/assets/<name>` serves its files. Everything else (`/health`, `/app-icon.png`) falls
 * through to the API.
 */
export function landingSite(
  landing: Config['landing'],
  latestApk: () => Promise<LatestApk | null>,
  market: () => Promise<LandingMarket>,
  stars: () => Promise<number | null>,
  dir: URL = LANDING_DIR,
): MiddlewareHandler {
  const template = readFileSync(fileURLToPath(new URL('index.html', dir)), 'utf8')
  const assets = loadAssets(dir)

  return async (c, next) => {
    const host = (c.req.header('host') ?? '').split(':')[0]?.toLowerCase()
    if (host !== landing.host || c.req.method !== 'GET') return next()
    const { path } = c.req
    if (path === '/') {
      c.header('cache-control', PAGE_CACHE)
      const [apk, onSolana, starCount] = await Promise.all([latestApk(), market(), stars()])
      return c.html(renderPage(template, landing, apk, onSolana, starCount))
    }
    if (path === '/download') {
      const apk = await latestApk()
      return c.redirect(apk?.url ?? `${landing.repoUrl}/releases/latest`, FOUND)
    }
    const asset = path.startsWith('/assets/') ? assets.get(path.slice('/assets/'.length)) : undefined
    if (asset !== undefined) {
      c.header('content-type', asset.type)
      c.header('cache-control', ASSET_CACHE)
      return c.body(asset.body)
    }
    return next()
  }
}
