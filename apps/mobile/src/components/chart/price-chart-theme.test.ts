import { describe, expect, it } from 'vitest'

import { priceChartTheme } from './price-chart-theme'

const dark = {
  card: 'rgb(14 20 28)',
  muted: 'rgb(154 166 182)',
  faint: 'rgb(118 128 142)',
  accent: 'rgb(182 207 241)',
  onAccent: 'rgb(7 11 17)',
  hairlineStrong: 'rgb(42 54 70)',
}

describe('priceChartTheme', () => {
  // The line is the accent in both themes: up and down colours mean a direction, and a price line is not one.
  it('draws the line in the accent with a faint accent area, whatever the move', () => {
    const theme = priceChartTheme('dark', dark)
    expect(theme.line).toBe('rgba(182, 207, 241, 1)')
    expect(theme.areaFrom).toBe('rgba(182, 207, 241, 0.12)')
    expect(theme.areaTo).toBe('rgba(182, 207, 241, 0)')
  })

  it('takes the grid of the chart library for each theme, and the close line in the strong hairline', () => {
    expect(priceChartTheme('dark', dark).grid).toBe('rgba(255,255,255,0.045)')
    expect(priceChartTheme('light', dark).grid).toBe('rgba(3,12,21,0.055)')
    expect(priceChartTheme('dark', dark).reference).toBe('rgba(42, 54, 70, 1)')
    expect(priceChartTheme('dark', dark).crosshair).toBe('rgba(154, 166, 182, 0.55)')
  })

  // The tag at the last price is the one filled mark on the scale: the accent with its own text colour, readable in both themes.
  it('fills the last-price tag with the accent and writes on it in the on-accent colour', () => {
    const theme = priceChartTheme('dark', dark)
    expect(theme.tagFill).toBe('rgba(182, 207, 241, 1)')
    expect(theme.tagText).toBe('rgba(7, 11, 17, 1)')
    expect(theme.scaleText).toBe('rgba(118, 128, 142, 1)')
  })
})
