import { useMemo } from 'react'
import { useCSSVariable, useUniwind } from 'uniwind'

import { type PriceChartTheme, priceChartTheme } from '@/components/chart/price-chart-theme'

function asColor(value: string | number | undefined): string {
  return typeof value === 'string' ? value : 'transparent'
}

/** The price chart in the Angler chart look of the theme on screen. The move is told by the text, not by the line. */
export function useChartTheme(): PriceChartTheme {
  const { theme } = useUniwind()
  const card = asColor(useCSSVariable('--color-app-card'))
  const muted = asColor(useCSSVariable('--color-app-muted'))
  const faint = asColor(useCSSVariable('--color-app-faint'))
  const accent = asColor(useCSSVariable('--color-app-accent'))
  const onAccent = asColor(useCSSVariable('--color-app-on-accent'))
  const hairlineStrong = asColor(useCSSVariable('--color-app-hairline-strong'))
  const scheme = theme === 'light' ? 'light' : 'dark'

  return useMemo(
    () => priceChartTheme(scheme, { card, muted, faint, accent, onAccent, hairlineStrong }),
    [accent, card, faint, hairlineStrong, muted, onAccent, scheme],
  )
}
