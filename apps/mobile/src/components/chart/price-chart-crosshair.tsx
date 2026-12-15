import { Circle, Line as SkiaLine, vec } from '@shopify/react-native-skia'
import { useState } from 'react'
import { View } from 'react-native'
import Animated, {
  runOnJS,
  type SharedValue,
  useAnimatedReaction,
  useAnimatedStyle,
  useDerivedValue,
} from 'react-native-reanimated'

import type { PriceChartTheme } from '@/components/chart/price-chart-theme'
import { Text } from '@/components/ui/text'
import { formatPrice } from '@/lib/format/format'

const LINE_WIDTH = 1
const DOT_RADIUS = 4
const DOT_RING_RADIUS = 6
// The chip is 20 dp high (h-5), centred on the finger.
const LABEL_HALF_HEIGHT = 10

type CrosshairProps = {
  bottom: number
  theme: PriceChartTheme
  top: number
  x: SharedValue<number>
  y: SharedValue<number>
}

/** The vertical line and the dot under the finger, drawn on the chart canvas. */
export function Crosshair({ bottom, theme, top, x, y }: CrosshairProps) {
  const from = useDerivedValue(() => vec(x.value, top))
  const to = useDerivedValue(() => vec(x.value, bottom))

  return (
    <>
      <SkiaLine color={theme.crosshair} p1={from} p2={to} strokeWidth={LINE_WIDTH} />
      <Circle color={theme.background} cx={x} cy={y} r={DOT_RING_RADIUS} />
      <Circle color={theme.line} cx={x} cy={y} r={DOT_RADIUS} />
    </>
  )
}

type CrosshairLabelProps = {
  /** Where the chip starts and its least width: over the last-price tag on the scale. */
  left: number
  minWidth: number
  price: SharedValue<number>
  y: SharedValue<number>
}

/**
 * The price under the finger in a chip on the scale, over the last-price tag. It is a view over the canvas with its own
 * state, so a step of the finger redraws the chip and not the chart.
 */
export function CrosshairLabel({ left, minWidth, price, y }: CrosshairLabelProps) {
  const [shown, setShown] = useState<number | null>(null)
  useAnimatedReaction(
    () => price.value,
    (value, previous) => {
      if (value !== previous) runOnJS(setShown)(value)
    },
  )
  const position = useAnimatedStyle(() => ({ transform: [{ translateY: y.value - LABEL_HALF_HEIGHT }] }))
  if (shown === null) return null

  return (
    <Animated.View pointerEvents="none" style={[{ position: 'absolute', top: 0, left, minWidth }, position]}>
      <View className="h-5 justify-center rounded-control bg-app-hairline-strong px-1.5">
        <Text className="text-caption" numberOfLines={1} weight="medium">
          {formatPrice(shown)}
        </Text>
      </View>
    </Animated.View>
  )
}
