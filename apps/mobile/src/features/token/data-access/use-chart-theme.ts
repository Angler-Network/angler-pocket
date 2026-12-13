import { useMemo } from 'react'
import { useCSSVariable, useUniwind } from 'uniwind'

import { type PriceChartTheme, priceChartTheme } from '@/components/price-chart-theme'

function asColor(value: string | number | undefined): string {
  return typeof value === 'string' ? value : 'transparent'
}

/** The price chart in the Angler chart look of the theme on screen. The move is told by the text, not by the line. */
export function useChartTheme(): PriceChartTheme {
  const { theme } = useUniwind()
  const card = asColor(useCSSVariable('--color-app-card'))
  const muted = asColor(useCSSVariable('--color-app-muted'))
  const accent = asColor(useCSSVariable('--color-app-accent'))
  const hairlineStrong = asColor(useCSSVariable('--color-app-hairline-strong'))
  const scheme = theme === 'light' ? 'light' : 'dark'

  return useMemo(
    () => priceChartTheme(scheme, { card, muted, accent, hairlineStrong }),
    [accent, card, hairlineStrong, muted, scheme],
  )
}
