import '../global.css'

import { Stack } from 'expo-router'
import { ShareIntentProvider } from 'expo-share-intent'
import * as SplashScreen from 'expo-splash-screen'
import { useEffect } from 'react'

import { AlertsFeatureFollowPrompt } from '@/features/alerts/alerts-feature-follow-prompt'
import { useExpireEarningsNight } from '@/features/alerts/data-access/use-expire-earnings-night'
import { useOpenOnNotification } from '@/features/alerts/data-access/use-open-on-notification'
import { useSyncAlertsWallet } from '@/features/alerts/data-access/use-sync-alerts-wallet'
import { AppProviders } from '@/features/core/data-access/app-providers'
import { useOpenSharedText } from '@/features/share/data-access/use-open-shared-text'
import { applyInitialTheme, useSavedTheme } from '@/features/shell/data-access/use-saved-theme'
import { useTheme } from '@/features/shell/data-access/use-theme'
import { ShellUiErrorBoundary } from '@/features/shell/ui/shell-ui-error-boundary'
import { useWelcomeGate } from '@/features/welcome/data-access/use-welcome-gate'
import { useWidgetSync } from '@/features/widget/data-access/use-widget-sync'

applyInitialTheme()

// The dark splash stays up until it is known whether the welcome screen comes first, so the home never flashes before it.
void SplashScreen.preventAutoHideAsync()

// A link, or a notification, that opens a story, a token or a swap directly still has the tabs under it: back goes there.
export const unstable_settings = { initialRouteName: '(tabs)' }

// expo-router shows this in place of any screen that throws while it draws, instead of its own developer screen.
export const ErrorBoundary = ShellUiErrorBoundary

export default function Layout() {
  return (
    <ShareIntentProvider>
      <AppProviders>
        <AppStack />
      </AppProviders>
    </ShareIntentProvider>
  )
}

function AppStack() {
  useOpenOnNotification()
  useExpireEarningsNight()
  useSyncAlertsWallet()
  useWidgetSync()
  const { backgroundColor, navigationHeaderOptions } = useTheme()
  const { ready: welcomeReady, showWelcome } = useWelcomeGate()
  const themeReady = useSavedTheme()
  const ready = welcomeReady && themeReady
  useOpenSharedText(welcomeReady && !showWelcome)

  useEffect(() => {
    if (ready) void SplashScreen.hideAsync()
  }, [ready])

  return (
    <>
      <Stack screenOptions={{ ...navigationHeaderOptions, contentStyle: { backgroundColor } }}>
        <Stack.Protected guard={showWelcome}>
          <Stack.Screen name="welcome" options={{ headerShown: false }} />
        </Stack.Protected>
        <Stack.Protected guard={!showWelcome}>
          <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
          <Stack.Screen name="after-hours/[id]" options={{ title: 'After Hours' }} />
          <Stack.Screen name="share" options={{ title: 'Shared text' }} />
          <Stack.Screen name="smart-wallet/[wallet]" options={{ title: 'Wallet' }} />
          <Stack.Screen name="stock/[ticker]" options={{ title: 'Stock' }} />
          <Stack.Screen name="swap/[id]" options={{ title: 'Trade' }} />
          <Stack.Screen name="token/[mint]" options={{ title: 'Token' }} />
        </Stack.Protected>
      </Stack>
      <AlertsFeatureFollowPrompt />
    </>
  )
}
