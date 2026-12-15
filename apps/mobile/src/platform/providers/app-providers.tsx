import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { MobileWalletProvider } from '@wallet-ui/react-native-kit'
import { HeroUINativeProvider } from 'heroui-native/provider'
import { View } from 'react-native'
import { GestureHandlerRootView } from 'react-native-gesture-handler'
import type { ReactNode } from 'react'

import { identity } from '@/config'
import { useAppFocus } from '@/platform/providers/use-app-focus'
import { ActiveWalletProvider } from '@/features/wallet/data-access/active-wallet'
import { appCluster } from '@/features/wallet/data-access/app-cluster'
import { ShellUiThemeStatusBar } from '@/platform/shell/shell-ui-theme-status-bar'

const queryClient = new QueryClient()

export function AppProviders({ children }: { children: ReactNode }) {
  useAppFocus()

  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <HeroUINativeProvider config={{ devInfo: { stylingPrinciples: false } }}>
        <QueryClientProvider client={queryClient}>
          <MobileWalletProvider cluster={appCluster} identity={identity}>
            <ActiveWalletProvider>
              <View className="flex-1 bg-app-panel">
                {children}
                <ShellUiThemeStatusBar />
              </View>
            </ActiveWalletProvider>
          </MobileWalletProvider>
        </QueryClientProvider>
      </HeroUINativeProvider>
    </GestureHandlerRootView>
  )
}
