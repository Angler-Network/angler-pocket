import { Button } from 'heroui-native/button'
import { View } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { ScopedTheme } from 'uniwind'

import { CoingeckoAttribution } from '@/components/coingecko-attribution'
import { Icon } from '@/components/icon'
import { Text } from '@/components/text'
import { WalletUiConnectButton } from '@/features/wallet/ui/wallet-ui-connect-button'

type WelcomeUiContentProps = {
  onConnect: () => Promise<unknown>
  onSkip: () => void
}

/** Always dark, whatever the theme of the phone: the product is used at night. */
export function WelcomeUiContent({ onConnect, onSkip }: WelcomeUiContentProps) {
  const insets = useSafeAreaInsets()

  return (
    <ScopedTheme theme="dark">
      <View
        className="flex-1 justify-between bg-app-panel px-6"
        style={{ paddingBottom: insets.bottom + 16, paddingTop: insets.top + 64 }}
      >
        <View className="gap-5">
          <View className="size-14 items-center justify-center rounded-full bg-app-chip">
            <Icon colorClassName="accent-app-brand" name="moon" size={26} />
          </View>
          <Text className="text-4xl leading-[42px] tracking-tight" weight="bold">
            Wall Street closes at 4. Solana does not.
          </Text>
          <Text className="text-base leading-6 text-app-muted">
            A tokenized stock is a token on Solana that tracks the share price and trades all day, every day.
          </Text>
        </View>
        <View className="gap-3">
          <WalletUiConnectButton connect={onConnect} size="lg">
            Connect wallet
          </WalletUiConnectButton>
          <Button onPress={onSkip} size="lg" variant="outline">
            Look around first
          </Button>
          <CoingeckoAttribution label="Data by CoinGecko" />
        </View>
      </View>
    </ScopedTheme>
  )
}
