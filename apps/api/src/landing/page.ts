import type { Config } from '../core/config'
import { demoSectionHtml } from './demo-video'
import type { LandingMarket } from './landing-market'
import { NO_PLATES } from './plates/plates'
import { platesHtml } from './plates/plates-html'
import { formatStars } from './stars'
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

/** "Watch the demo" in the footer, only when a page of the demo video is set. */
function demoLink(url: string | undefined): string {
  return url === undefined ? '' : `<a href="${escapeHtml(url)}">Watch the demo</a>`
}

const NO_MARKET: LandingMarket = { stocks: [], alerts: [], plates: NO_PLATES }

/**
 * The page: the template with the links, the release line, the band of stocks, the alert cards and the demo section put
 * in. Every value is escaped.
 */
export function renderPage(
  template: string,
  landing: Config['landing'],
  apk: LatestApk | null,
  market: LandingMarket = NO_MARKET,
  stars: number | null = null,
  nowIso: string = new Date().toISOString(),
): string {
  const phones = platesHtml(market.plates, { ...landing, nowIso })
  // No stars yet reads as a dead project: the button then says only "GitHub".
  const shownStars = stars === 0 ? null : stars
  const values: Record<string, string> = {
    origin: escapeHtml(`https://${landing.host}`),
    github: escapeHtml(landing.repoUrl),
    releases: escapeHtml(`${landing.repoUrl}/releases/latest`),
    api: escapeHtml(landing.apiUrl),
    release: escapeHtml(releaseLine(apk)),
    marquee: marqueeHtml(market.stocks, landing.links.coingecko),
    alerts: alertStackHtml(market.alerts),
    year: String(new Date(nowIso).getUTCFullYear()),
    stars: shownStars === null ? '' : `<span class="gh-count">${escapeHtml(formatStars(shownStars))}</span>`,
    starsLabel: escapeHtml(
      shownStars === null ? 'Angler Pocket on GitHub' : `Angler Pocket on GitHub, ${shownStars} stars`,
    ),
    demo: demoLink(landing.demoVideoUrl),
    demoSection: demoSectionHtml(landing.demoVideoUrl, landing.embeds),
    angler: escapeHtml(landing.links.angler),
    coingecko: escapeHtml(landing.links.coingecko),
    alertPhone: phones.alert,
    quotePhone: phones.quote,
    boardPhone: phones.board,
  }
  return template.replace(/\{\{(\w+)\}\}/g, (match, key: string) => values[key] ?? match)
}
