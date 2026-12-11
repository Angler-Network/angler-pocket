import '../global.css'

import { Stack } from 'expo-router'
import * as SplashScreen from 'expo-splash-screen'
import { useEffect } from 'react'

import { useExpireEarningsNight } from '@/features/alerts/data-access/use-expire-earnings-night'
import { useOpenOnNotification } from '@/features/alerts/data-access/use-open-on-notification'
import { useSyncAlertsWallet } from '@/features/alerts/data-access/use-sync-alerts-wallet'
import { AppProviders } from '@/features/core/data-access/app-providers'
import { useTheme } from '@/features/shell/data-access/use-theme'
import { useWelcome } from '@/features/welcome/data-access/use-welcome'
import { useWidgetSync } from '@/features/widget/data-access/use-widget-sync'

// The dark splash stays up until it is known whether the welcome screen comes first, so the home never flashes before it.
void SplashScreen.preventAutoHideAsync()

// A link, or a notification, that opens a story, a token or a swap directly still has the tabs under it: back goes there.
export const unstable_settings = { initialRouteName: '(tabs)' }

export default function Layout() {
  return (
    <AppProviders>
      <AppStack />
    </AppProviders>
  )
}

function AppStack() {
  useOpenOnNotification()
  useExpireEarningsNight()
  useSyncAlertsWallet()
  useWidgetSync()
  const { backgroundColor, navigationHeaderOptions } = useTheme()
  const { seen } = useWelcome()
  const showWelcome = seen === false

  useEffect(() => {
    if (seen !== undefined) void SplashScreen.hideAsync()
  }, [seen])

  return (
    <Stack screenOptions={{ ...navigationHeaderOptions, contentStyle: { backgroundColor } }}>
      <Stack.Protected guard={showWelcome}>
        <Stack.Screen name="welcome" options={{ headerShown: false }} />
      </Stack.Protected>
      <Stack.Protected guard={!showWelcome}>
        <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
        <Stack.Screen name="after-hours/[id]" options={{ title: 'After Hours' }} />
        <Stack.Screen name="news" options={{ title: 'News' }} />
        <Stack.Screen name="swap/[id]" options={{ title: 'Swap' }} />
        <Stack.Screen name="token/[mint]" options={{ title: 'Token' }} />
      </Stack.Protected>
    </Stack>
  )
}
