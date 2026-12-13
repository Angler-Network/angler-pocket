import type { Config } from '../config'
import type { LandingMarket } from './market'
import type { LatestApk } from './release'
import { alertStackHtml, escapeHtml, marqueeHtml } from './sections'

const BYTES_PER_MB = 1_048_576
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']

/** "13 Dec 2026", in UTC, with month names written here so the output does not depend on the ICU data of the host. */
function formatDay(iso: string): string {
  const date = new Date(iso)
  return `${date.getUTCDate()} ${MONTHS[date.getUTCMonth()]} ${date.getUTCFullYear()}`
}

/** The line under the download button: "v0.2.2 · 62 MB · Android, arm64 · 13 Dec 2026". */
export function releaseLine(apk: LatestApk | null): string {
  if (apk === null) return 'The latest release on GitHub · Android, arm64'
  const parts = [apk.version, `${Math.round(apk.sizeBytes / BYTES_PER_MB)} MB`, 'Android, arm64']
  if (apk.publishedAt !== null) parts.push(formatDay(apk.publishedAt))
  return parts.join(' · ')
}

function videoBlock(videoUrl: string | undefined): string {
  if (videoUrl === undefined) return ''
  return `<div class="video"><iframe src="${escapeHtml(videoUrl)}" title="Angler Pocket demo video" loading="lazy" allow="encrypted-media; picture-in-picture; fullscreen" allowfullscreen></iframe></div>`
}

const NO_MARKET: LandingMarket = { stocks: [], alerts: [] }

/**
 * The page: the template with the links, the release line, the video block, the band of stocks and the alert cards put
 * in. Every value is escaped.
 */
export function renderPage(
  template: string,
  landing: Config['landing'],
  apk: LatestApk | null,
  market: LandingMarket = NO_MARKET,
): string {
  const values: Record<string, string> = {
    origin: escapeHtml(`https://${landing.host}`),
    github: escapeHtml(landing.repoUrl),
    releases: escapeHtml(`${landing.repoUrl}/releases/latest`),
    api: escapeHtml(landing.apiUrl),
    release: escapeHtml(releaseLine(apk)),
    video: videoBlock(landing.videoUrl),
    marquee: marqueeHtml(market.stocks),
    alerts: alertStackHtml(market.alerts),
    year: String(new Date().getUTCFullYear()),
  }
  return template.replace(/\{\{(\w+)\}\}/g, (match, key: string) => values[key] ?? match)
}
