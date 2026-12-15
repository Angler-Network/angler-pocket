import { escapeHtml } from '../sections'

const UNPRICED = '—'
const SIGNIFICANT_BELOW_ONE = 4
// The sparkline of a Markets row of the app, in its own units.
const SPARK = { width: 64, height: 28, inset: 2 } as const

const dollars = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' })
const smallDollars = new Intl.NumberFormat('en-US', {
  style: 'currency',
  currency: 'USD',
  maximumSignificantDigits: SIGNIFICANT_BELOW_ONE,
})

/** "$128.56", or four significant digits under one dollar, or the dash of a missing price: as the app writes a price. */
export function formatPrice(value: number | null): string {
  if (value === null) return UNPRICED
  return value >= 1 ? dollars.format(value) : smallDollars.format(value)
}

/** The logo of a stock in a round frame of `size` px; the first letter of the ticker when there is no https logo. */
export function logoHtml(ticker: string, logoUrl: string | null, size: number): string {
  if (logoUrl === null || !logoUrl.startsWith('https://')) {
    return `<span class="pp-logo pp-letter" style="width:${size}px;height:${size}px">${escapeHtml(ticker.charAt(0))}</span>`
  }
  return `<img class="pp-logo" src="${escapeHtml(logoUrl)}" alt="" width="${size}" height="${size}" loading="lazy" decoding="async" referrerpolicy="no-referrer" />`
}

/** The line of a row's prices since the close, in the app's 64 x 28 sparkline box; nothing for fewer than two prices. */
export function sparklineHtml(series: readonly number[], direction: string): string {
  if (series.length < 2) return '<span class="pp-spark"></span>'
  const low = Math.min(...series)
  const high = Math.max(...series)
  const span = high - low || 1
  const step = (SPARK.width - SPARK.inset * 2) / (series.length - 1)
  const points = series
    .map((value, index) => {
      const x = SPARK.inset + index * step
      const y = SPARK.inset + (1 - (value - low) / span) * (SPARK.height - SPARK.inset * 2)
      return `${index === 0 ? 'M' : 'L'}${x.toFixed(1)} ${y.toFixed(1)}`
    })
    .join(' ')
  return `<svg class="pp-spark ${direction}" viewBox="0 0 ${SPARK.width} ${SPARK.height}" aria-hidden="true"><path d="${points}" /></svg>`
}

/** The status bar of a phone: the time and the signal, wifi and battery marks. */
export function statusBarHtml(time: string): string {
  return (
    `<div class="pp-status"><span>${escapeHtml(time)}</span><span class="pp-status-icons" aria-hidden="true">` +
    `<i class="pp-signal"></i><i class="pp-wifi"></i><i class="pp-battery"></i></span></div>`
  )
}

/**
 * A phone of the exact 9:19.5 ratio of a modern Android phone, with the plate drawn in it at the 360 dp width of the
 * app and zoomed to the frame, so the type stays sharp and the plate never stretches.
 */
export function deviceHtml(label: string, plate: string): string {
  return `<div class="pp-device" role="img" aria-label="${escapeHtml(label)}"><div class="pp-screen"><div class="pp-plate">${plate}</div></div></div>`
}
