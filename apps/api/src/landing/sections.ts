import type { AlertCard, MarqueeStock } from './landing-market'

const MINUS = '−'
// The band draws each row's stocks this many times, so the slide of half its width loops with no gap on a wide screen.
const ROW_COPIES = 4
// Rows of the band: the front row and the one behind it drift in opposite directions at their own pace (seconds).
const ROW_DURATIONS = [150, 178] as const

export function escapeHtml(text: string): string {
  return text.replace(/[&<>"']/g, (char) => `&#${char.charCodeAt(0)};`)
}

/** "+1.20%", "−0.40%" (a true minus), "0.00%": rounded first, so a move that rounds to zero has no sign. */
export function formatMove(percent: number): string {
  const rounded = Number(percent.toFixed(2))
  const sign = rounded > 0 ? '+' : rounded < 0 ? MINUS : ''
  return `${sign}${Math.abs(rounded).toFixed(2)}%`
}

export function tone(percent: number): string {
  const rounded = Number(percent.toFixed(2))
  return rounded > 0 ? 'up' : rounded < 0 ? 'down' : 'flat'
}

/** Only an https logo goes into the page; anything else shows the first letter of the ticker. */
function logo(stock: MarqueeStock): string {
  const url = stock.logoUrl !== null && stock.logoUrl.startsWith('https://') ? stock.logoUrl : null
  if (url === null) return `<span class="asset-icon asset-letter">${escapeHtml(stock.ticker.charAt(0))}</span>`
  return `<img class="asset-icon" src="${escapeHtml(url)}" alt="" width="44" height="44" loading="lazy" decoding="async" referrerpolicy="no-referrer" />`
}

function chip(stock: MarqueeStock): string {
  return (
    `<span class="asset">${logo(stock)}<span class="asset-text">` +
    `<span class="asset-name">${escapeHtml(stock.company)}</span>` +
    `<span class="asset-ticker">${escapeHtml(stock.ticker)} <b class="${tone(stock.movePct)}">${formatMove(stock.movePct)}</b></span>` +
    `</span></span>`
  )
}

/**
 * The coverage section: its heading and the band of logos of the stocks Pocket covers, in two rows that drift in opposite
 * directions, as on the Angler landing. Empty when the board could not be read: the page then has no such section.
 */
export function marqueeHtml(stocks: readonly MarqueeStock[], coingeckoUrl: string): string {
  if (stocks.length === 0) return ''
  const half = Math.ceil(stocks.length / 2)
  const rows = [stocks.slice(0, half), stocks.slice(half)].filter((row) => row.length > 0)
  const list = stocks
    .map((stock) => `<li>${escapeHtml(stock.company)} (${escapeHtml(stock.ticker)}) ${formatMove(stock.movePct)}</li>`)
    .join('')
  const bands = rows
    .map((row, index) => {
      const chips = Array.from({ length: ROW_COPIES }, () => row.map(chip).join('')).join('')
      const direction = index % 2 === 1 ? ' assets-row--reverse' : ' assets-row--far'
      return `<div class="assets-row${direction}" style="--dur:${ROW_DURATIONS[index % ROW_DURATIONS.length]}s" aria-hidden="true">${chips}</div>`
    })
    .join('')
  return (
    `<section class="section" id="coverage" data-reveal-group><div class="wrap">` +
    `<p class="sec-label"><span class="sec-num">02</span>Coverage</p><div class="sec-head">` +
    `<h2 class="sec-title">Every tokenized stock with a real pool, priced on Solana.</h2>` +
    `<p class="sec-lede reveal">The deepest pools first, with the move since the last close. <a class="attrib" href="${escapeHtml(coingeckoUrl)}">Data by CoinGecko</a>, read when this page was served.</p>` +
    `</div></div><div class="assets reveal"><ul class="sr-only">${list}</ul>${bands}</div></section>`
  )
}

/** One alert as a card of the landing's news stack: the label, the ticker, the direction and the move, then the headline. */
function alertCard(alert: AlertCard, index: number): string {
  const direction = tone(alert.movePct)
  const slot = index === 0 ? 'front' : index === 1 ? 'd1' : 'hidden'
  const since = alert.since === 'close' ? 'since the close' : 'since the news'
  const context = [alert.source, `${formatMove(alert.movePct)} on Solana ${since}`].filter(Boolean).join(' · ')
  return (
    `<article class="nf-card" data-slot="${slot}"${index === 0 ? '' : ' aria-hidden="true"'}><div class="nf-inner">` +
    `<div class="nf-badges"><span class="nf-badge nf-label">After hours</span>` +
    `<span class="nf-badge">${escapeHtml(alert.ticker)}</span>` +
    `<span class="nf-badge nf-dir nf-dir--${direction}">${formatMove(alert.movePct)}</span></div>` +
    `<p class="nf-headline">${escapeHtml(alert.headline)}</p>` +
    `<p class="nf-context">${escapeHtml(context)}</p></div></article>`
  )
}

// The card of a quiet feed: an alert in the words of the app, so the stack is never empty.
const EXAMPLE_ALERT: AlertCard = {
  ticker: 'NVDA',
  headline: 'Nvidia unveils a new chip after the bell',
  source: null,
  movePct: 1.2,
  since: 'close',
}

/** The alert cards of the hero, newest in front; one example card when the feed has no story with a move. */
export function alertStackHtml(alerts: readonly AlertCard[]): string {
  return (alerts.length === 0 ? [EXAMPLE_ALERT] : alerts).map(alertCard).join('')
}
