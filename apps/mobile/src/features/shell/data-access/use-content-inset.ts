import { useWindowDimensions } from 'react-native'
import { useCSSVariable } from 'uniwind'

const REM_PX = 16

function toPixels(value: string | number | undefined): number | undefined {
  if (typeof value === 'number') return value
  const match = typeof value === 'string' ? /^([\d.]+)(rem|px)$/.exec(value) : null
  if (match?.[1] === undefined) return undefined
  return match[2] === 'rem' ? Number(match[1]) * REM_PX : Number(match[1])
}

/** The space left of the content column of a wide screen (`--container-content`), so a header can start where the cards do. */
export function useContentInset(): number {
  const { width } = useWindowDimensions()
  const columnWidth = toPixels(useCSSVariable('--container-content'))
  return columnWidth === undefined ? 0 : Math.max(0, (width - columnWidth) / 2)
}
