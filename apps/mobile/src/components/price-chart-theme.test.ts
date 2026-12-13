import { describe, expect, it } from 'vitest'

import { priceChartTheme } from './price-chart-theme'

const dark = {
  card: 'rgb(14 20 28)',
  muted: 'rgb(154 166 182)',
  accent: 'rgb(182 207 241)',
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
})
