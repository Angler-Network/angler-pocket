import { StyleSheet } from 'react-native'
import Svg, { Defs, LinearGradient, Rect, Stop } from 'react-native-svg'
import { useCSSVariable } from 'uniwind'

type GradientBackdropProps = {
  /** The token the gradient starts from; it fades into the panel color at the bottom. */
  from: '--color-app-night' | '--color-app-day'
}

const GRADIENT_ID = 'backdrop'

function asColor(value: string | number | undefined): string {
  return typeof value === 'string' ? value : 'transparent'
}

/** Fills its parent with a vertical fade from a theme token into the panel. Drawn with SVG, so it needs no native module. */
export function GradientBackdrop({ from }: GradientBackdropProps) {
  const start = asColor(useCSSVariable(from))
  const end = asColor(useCSSVariable('--color-app-panel'))

  return (
    <Svg height="100%" pointerEvents="none" style={StyleSheet.absoluteFill} width="100%">
      <Defs>
        <LinearGradient id={GRADIENT_ID} x1="0" x2="0" y1="0" y2="1">
          <Stop offset="0" stopColor={start} />
          <Stop offset="1" stopColor={end} />
        </LinearGradient>
      </Defs>
      <Rect fill={`url(#${GRADIENT_ID})`} height="100%" width="100%" x="0" y="0" />
    </Svg>
  )
}
