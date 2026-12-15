import { createHash } from 'node:crypto'
import { readdirSync, readFileSync } from 'node:fs'
import { extname } from 'node:path'
import { fileURLToPath } from 'node:url'

import type { Context, MiddlewareHandler } from 'hono'

import type { Config } from '../../core/config'
import { byteRange } from '../../landing/byte-range'
import type { LandingMarket } from '../../landing/landing-market'
import { renderPage } from '../../landing/page'
import type { LatestApk } from '../../landing/release'

const LANDING_DIR = new URL('../../../public/landing/', import.meta.url)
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
const VERSION_LENGTH = 12
const ASSET_URL = /\/assets\/([\w.-]+)/g
// The pages that the store listing and the app link to, each a file of the landing folder.
const LEGAL_PAGES = ['privacy', 'terms'] as const

type Asset = { body: Uint8Array<ArrayBuffer>; type: string; version: string }

function loadAssets(dir: URL): Map<string, Asset> {
  const assets = new Map<string, Asset>()
  for (const name of readdirSync(fileURLToPath(dir))) {
    const type = TYPES[extname(name)]
    if (type !== undefined) {
      const body = new Uint8Array(readFileSync(fileURLToPath(new URL(name, dir))))
      const version = createHash('sha256').update(body).digest('hex').slice(0, VERSION_LENGTH)
      assets.set(name, { body, type, version })
    }
  }
  return assets
}

/**
 * Each asset URL of the page with the hash of the file's content, `/assets/site.js?v=…`: a deploy that changes a file
 * changes its URL, so neither the edge cache nor a browser keeps serving the old file for the day it may cache it.
 */
function versionAssetUrls(html: string, assets: Map<string, Asset>): string {
  return html.replace(ASSET_URL, (url, name: string) => {
    const asset = assets.get(name)
    return asset === undefined ? url : `${url}?v=${asset.version}`
  })
}

/**
 * The one-page site of the app, for requests to the landing host only: `/` is the page, `/download` redirects to the
 * phone APK of the latest release, `/privacy` and `/terms` are the legal pages of the store listing, `/assets/<name>` serves its files. Everything else (`/health`, `/app-icon.png`) falls
 * through to the API.
 */
export function landingSite(
  landing: Config['landing'],
  latestApk: (options?: { fresh?: boolean }) => Promise<LatestApk | null>,
  market: () => Promise<LandingMarket>,
  stars: () => Promise<number | null>,
  dir: URL = LANDING_DIR,
): MiddlewareHandler {
  const template = readFileSync(fileURLToPath(new URL('index.html', dir)), 'utf8')
  const assets = loadAssets(dir)
  const legal = new Map<string, string>(
    LEGAL_PAGES.map((name) => [`/${name}`, readFileSync(fileURLToPath(new URL(`${name}.html`, dir)), 'utf8')] as const),
  )

  return async (c, next) => {
    const host = (c.req.header('host') ?? '').split(':')[0]?.toLowerCase()
    // HEAD gets the answer of GET without its body (Hono drops it), as link checkers ask with HEAD.
    if (host !== landing.host || (c.req.method !== 'GET' && c.req.method !== 'HEAD')) return next()
    const { path } = c.req
    if (path === '/') {
      c.header('cache-control', PAGE_CACHE)
      const [apk, onSolana, starCount] = await Promise.all([latestApk(), market(), stars()])
      return c.html(versionAssetUrls(renderPage(template, landing, apk, onSolana, starCount), assets))
    }
    if (path === '/download') {
      // Never cached on the way: the link must follow the next release, not the one of an hour ago.
      c.header('cache-control', 'no-store')
      const apk = await latestApk({ fresh: true })
      return c.redirect(apk?.url ?? `${landing.repoUrl}/releases/latest`, FOUND)
    }
    const legalPage = legal.get(path)
    if (legalPage !== undefined) {
      c.header('cache-control', PAGE_CACHE)
      return c.html(versionAssetUrls(legalPage, assets))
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
