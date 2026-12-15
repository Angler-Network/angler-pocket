import { View } from 'react-native'
import Svg, { Path } from 'react-native-svg'
import { useCSSVariable } from 'uniwind'

import { MARK_PATH, MARK_VIEW_BOX } from '@/components/brand/brand-mark-path'
import { Text } from '@/components/ui/text'

const MARK_SIZE = 24

type BrandMarkProps = { size?: number }

/** The Angler mark: the light fill on the dark theme, the dark fill on the light theme. */
function BrandMark({ size = MARK_SIZE }: BrandMarkProps) {
  const fill = useCSSVariable('--color-app-mark')
  return (
    <Svg accessible={false} height={size} viewBox={MARK_VIEW_BOX} width={size}>
      <Path d={MARK_PATH} fill={typeof fill === 'string' ? fill : undefined} fillRule="evenodd" />
    </Svg>
  )
}

/** The mark left of the wordmark "Angler Pocket", as every Angler product names itself in its header. */
export function BrandLockup() {
  return (
    <View
      accessibilityLabel="Angler Pocket"
      accessibilityRole="header"
      accessible
      className="flex-row items-center gap-2"
    >
      <BrandMark />
      <Text className="text-title" numberOfLines={1} weight="semibold">
        Angler Pocket
      </Text>
    </View>
  )
}
