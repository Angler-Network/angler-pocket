import { readdirSync, readFileSync } from 'node:fs'
import { extname } from 'node:path'
import { fileURLToPath } from 'node:url'

import type { Context, MiddlewareHandler } from 'hono'

import type { Config } from '../config'
import { byteRange } from './byte-range'
import type { LandingMarket } from './market'
import { renderPage } from './page'
import type { LatestApk } from './release'

const LANDING_DIR = new URL('../../public/landing/', import.meta.url)
const TYPES: Record<string, string> = {
  '.png': 'image/png',
  '.webp': 'image/webp',
  '.mp4': 'video/mp4',
  '.webm': 'video/webm',
  '.svg': 'image/svg+xml',
  '.woff2': 'font/woff2',
  '.js': 'text/javascript; charset=utf-8',
}
// The page names its release, so it is kept briefly; the assets never change under one name within a deploy.
const PAGE_CACHE = 'public, max-age=300'
const ASSET_CACHE = 'public, max-age=86400'
const FOUND = 302
const PARTIAL_CONTENT = 206
const RANGE_NOT_SATISFIABLE = 416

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
    // HEAD gets the answer of GET without its body (Hono drops it), as link checkers ask with HEAD.
    if (host !== landing.host || (c.req.method !== 'GET' && c.req.method !== 'HEAD')) return next()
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
      c.header('accept-ranges', 'bytes')
      return sendAsset(c, asset.body)
    }
    return next()
  }
}

/** The file, or the part of it that the `Range` header asks for. */
function sendAsset(c: Context, body: Uint8Array<ArrayBuffer>): Response {
  const range = byteRange(c.req.header('range'), body.length)
  if (range === null) return c.body(body)
  if (range === 'unsatisfiable') {
    c.header('content-range', `bytes */${body.length}`)
    return c.body(null, RANGE_NOT_SATISFIABLE)
  }
  c.header('content-range', `bytes ${range.start}-${range.end}/${body.length}`)
  return c.body(body.subarray(range.start, range.end + 1), PARTIAL_CONTENT)
}
