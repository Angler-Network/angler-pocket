import { Image, Linking, Pressable, View } from 'react-native'

import logoOnDark from '../../assets/images/coingecko-logo-dark.png'
import logoOnLight from '../../assets/images/coingecko-logo-light.png'

import { Text } from '@/components/text'
import { links } from '@/config'
import { useTheme } from '@/features/shell/data-access/use-theme'
import { cn } from '@/lib/cn'

// The logo files are the official CoinGecko lockup from its brand kit, unaltered: white lettering for dark surfaces, dark for light ones.
const LOGO_HEIGHT = 18
const LOGO_ASPECT = 600 / 131

type CoingeckoLogoAttributionProps = { className?: string }

/** "Data by" and the CoinGecko logo, linked: for the screens whose numbers come from CoinGecko. The other screens use the text form. */
export function CoingeckoLogoAttribution({ className }: CoingeckoLogoAttributionProps) {
  const { isLight } = useTheme()

  return (
    <Pressable
      accessibilityLabel="Data by CoinGecko, opens coingecko.com"
      accessibilityRole="link"
      className={cn('items-center py-3', className)}
      hitSlop={8}
      onPress={() => void Linking.openURL(links.coingecko)}
    >
      <View className="flex-row items-center gap-2">
        <Text className="text-caption text-app-faint" weight="medium">
          Data by
        </Text>
        <Image
          accessible={false}
          source={isLight ? logoOnLight : logoOnDark}
          style={{ height: LOGO_HEIGHT, width: LOGO_HEIGHT * LOGO_ASPECT }}
        />
      </View>
    </Pressable>
  )
}
