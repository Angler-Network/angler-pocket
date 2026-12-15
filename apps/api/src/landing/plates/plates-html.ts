import type { Config } from '../../core/config'
import { formatCountdown, longDayIn, timeIn, weekdayIn } from '../clock'
import { deviceHtml, formatPrice, logoHtml, sparklineHtml, statusBarHtml } from './plate-parts'
import type { Plates } from './plates'
import { escapeHtml, formatMove, tone } from '../sections'

type Clock = Pick<Config['landing'], 'exchangeTimeZone' | 'exchangeZoneLabel' | 'quoteUsdc'> & { nowIso: string }

// The quote amount in shares keeps four decimals, as the app writes a small amount of a stock token.
const SHARE_DECIMALS = 4
const MARK = '<img class="pp-mark" src="/assets/mark.svg" alt="" width="18" height="18" />'
// The buy amount chips of the trade screen of the app, in USDC.
const BUY_CHIPS = [10, 25, 50, 100] as const

function sinceClose(plates: Plates, clock: Clock): string {
  return plates.market === null
    ? 'since the close'
    : `since ${weekdayIn(plates.market.lastCloseAt, clock.exchangeTimeZone)} close`
}

/** "Wall Street closed · opens Mon 9:30 AM ET", as the sub-text of an alert and the header of the trade screen. */
function marketLine(plates: Plates, clock: Clock): string {
  const { market } = plates
  if (market === null) return 'Wall Street closed'
  if (market.isOpen) return 'Wall Street open'
  const open = `${weekdayIn(market.nextOpenAt, clock.exchangeTimeZone)} ${timeIn(market.nextOpenAt, clock.exchangeTimeZone)} ${clock.exchangeZoneLabel}`
  return `Wall Street closed · opens ${open}`
}

/** The Markets screen: the Angler header, the state of Wall Street with the next bell, the tabs and the first movers. */
function boardPlate(plates: Plates, clock: Clock): string {
  const { market } = plates
  const open = market?.isOpen === true
  const bell = market === null ? '' : open ? market.nextCloseAt : market.nextOpenAt
  const left = bell === '' ? 0 : Date.parse(bell) - Date.parse(clock.nowIso)
  const at = () =>
    `${weekdayIn(bell, clock.exchangeTimeZone)} ${timeIn(bell, clock.exchangeTimeZone)} ${clock.exchangeZoneLabel}`
  const label =
    market === null
      ? 'Tokenized stocks on Solana'
      : left > 0
        ? `${open ? 'closes' : 'opens'} in ${formatCountdown(left)} · ${at()}`
        : `${open ? 'closes' : 'opens'} ${at()}`
  const pill =
    market === null
      ? ''
      : `<span class="pp-pill${open ? ' is-open' : ''}"><i aria-hidden="true"></i>${open ? 'Open' : 'Closed'}</span>`
  const rows = plates.rows
    .map((row) => {
      const direction = tone(row.movePct)
      return (
        `<div class="pp-row">${logoHtml(row.ticker, row.logoUrl, 36)}` +
        `<div class="pp-row-name"><b>${escapeHtml(row.ticker)}</b><span>${escapeHtml(row.company)}</span></div>` +
        sparklineHtml(row.series, direction) +
        `<div class="pp-row-price"><b>${formatPrice(row.priceUsd)}</b><span class="${direction}">${formatMove(row.movePct)}</span></div></div>`
      )
    })
    .join('')
  return (
    statusBarHtml(timeIn(clock.nowIso, clock.exchangeTimeZone)) +
    `<div class="pp-appbar">${MARK}<b>Angler Pocket</b><span class="pp-chip">Connect</span></div>` +
    `<div class="pp-clock"><b>Wall Street is ${open ? 'open' : 'closed'}</b>` +
    `<div class="pp-bell">${pill}<span>${escapeHtml(label)}</span></div>` +
    (plates.stockCount > 0 ? `<span>${plates.stockCount} stocks on Solana</span>` : '') +
    `</div>` +
    `<div class="pp-tabs"><span class="is-on">Movers</span><span>News</span><span>Following</span></div>` +
    `<div class="pp-card"><div class="pp-card-head"><b>${escapeHtml(sinceClose(plates, clock).replace('since', 'Since'))}</b>` +
    `<span>${plates.rows.length}</span></div>${rows || '<p class="pp-empty">The board is loading.</p>'}</div>`
  )
}

/** The trade screen: the stock, the amount in USDC, the quote at the live price and the button that opens the wallet. */
function quotePlate(plates: Plates, clock: Clock): string {
  const { quote } = plates
  const ticker = quote?.ticker ?? 'NVDA'
  const symbol = quote?.symbol ?? `${ticker}x`
  const price = quote?.priceUsd ?? null
  const shares = price === null ? '—' : (clock.quoteUsdc / price).toFixed(SHARE_DECIMALS)
  const gap =
    quote?.gapPct === null || quote?.gapPct === undefined
      ? `${formatMove(quote?.movePct ?? 0)} ${sinceClose(plates, clock)}`
      : `Solana pool ${formatMove(quote.gapPct)} against all venues`
  const chips = BUY_CHIPS.map(
    (amount) => `<span class="${amount === clock.quoteUsdc ? 'is-on' : ''}">$${amount}</span>`,
  ).join('')
  return (
    statusBarHtml(timeIn(clock.nowIso, clock.exchangeTimeZone)) +
    `<div class="pp-stackbar"><span class="pp-back" aria-hidden="true"></span><b>Buy ${escapeHtml(quote?.company ?? ticker)}</b></div>` +
    `<div class="pp-trade-head">${logoHtml(ticker, quote?.logoUrl ?? null, 28)}` +
    `<span>${escapeHtml(symbol)} · ${formatPrice(price)} · ${escapeHtml(marketLine(plates, clock).split(' · ')[0] ?? '')}</span></div>` +
    `<div class="pp-card pp-pad"><span class="pp-cap">You pay</span><div class="pp-amount"><b>$ ${clock.quoteUsdc}</b><span>USDC</span></div>` +
    `<div class="pp-chips">${chips}</div></div>` +
    `<div class="pp-card pp-pad"><span class="pp-cap">You get, about</span><b class="pp-figure">${shares} ${escapeHtml(symbol)}</b>` +
    `<span class="pp-line">1 ${escapeHtml(symbol)} = ${formatPrice(price)}</span><span class="pp-line">${escapeHtml(gap)}</span></div>` +
    `<div class="pp-button">Confirm in wallet</div>`
  )
}

/**
 * The lock screen with the After Hours alert: the move the story was picked by (since the close, else since the news), the
 * headline, the market line and Buy, Sell. With no picked story the title names no move.
 */
function alertPlate(plates: Plates, clock: Clock): string {
  const { alert } = plates
  const ticker = alert?.ticker ?? plates.quote?.ticker ?? 'NVDA'
  const headline = alert?.headline ?? 'News about the stock broke while Wall Street was closed'
  const since = alert?.since === 'close' ? sinceClose(plates, clock) : 'since the news'
  const title = alert === null ? `${ticker} news` : `${ticker} ${formatMove(alert.movePct)} ${since}`
  return (
    statusBarHtml('') +
    `<div class="pp-lock"><span>${escapeHtml(longDayIn(clock.nowIso, clock.exchangeTimeZone))}</span>` +
    `<b>${escapeHtml(timeIn(clock.nowIso, clock.exchangeTimeZone).replace(/ [AP]M$/, ''))}</b></div>` +
    `<div class="pp-notif"><div class="pp-notif-top">${MARK}<span>Angler Pocket · now</span></div>` +
    `<b>${escapeHtml(title)}</b><p>${escapeHtml(headline)}</p>` +
    `<span class="pp-notif-sub">${escapeHtml(marketLine(plates, clock))}</span>` +
    `<div class="pp-notif-actions"><span>Buy</span><span>Sell</span></div></div>`
  )
}

/** The three phones of the page, filled with what the board and the feed hold when the page is served. */
export function platesHtml(plates: Plates, clock: Clock): { alert: string; quote: string; board: string } {
  return {
    alert: deviceHtml('An After Hours alert on the lock screen, with Buy and Sell', alertPlate(plates, clock)),
    quote: deviceHtml(
      `The trade screen with a quote of ${clock.quoteUsdc} USDC at the live price`,
      quotePlate(plates, clock),
    ),
    board: deviceHtml('Markets: Wall Street is closed, the movers since the close', boardPlate(plates, clock)),
  }
}
