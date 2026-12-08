import '../global.css'

import Ionicons from '@expo/vector-icons/Ionicons'
import { Tabs } from 'expo-router/js-tabs'
import type { ComponentProps } from 'react'
import type { ColorValue } from 'react-native'

import { fonts } from '@/config'
import { useExpireEarningsNight } from '@/features/alerts/data-access/use-expire-earnings-night'
import { useOpenOnNotification } from '@/features/alerts/data-access/use-open-on-notification'
import { useSyncAlertsWallet } from '@/features/alerts/data-access/use-sync-alerts-wallet'
import { useWidgetSync } from '@/features/widget/data-access/use-widget-sync'
import { AppProviders } from '@/features/core/data-access/app-providers'
import { useTheme } from '@/features/shell/data-access/use-theme'

type IconName = ComponentProps<typeof Ionicons>['name']

function tabIcon(active: IconName, inactive: IconName) {
  return function TabIcon({ color, focused, size }: { color: ColorValue; focused: boolean; size: number }) {
    return (
      <Ionicons color={typeof color === 'string' ? color : undefined} name={focused ? active : inactive} size={size} />
    )
  }
}

export default function Layout() {
  return (
    <AppProviders>
      <AppTabs />
    </AppProviders>
  )
}

function AppTabs() {
  useOpenOnNotification()
  useExpireEarningsNight()
  useSyncAlertsWallet()
  useWidgetSync()
  const { backgroundColor, cardColor, hairlineColor, mutedColor, navigationHeaderOptions } = useTheme()

  return (
    <Tabs
      backBehavior="history"
      screenOptions={{
        ...navigationHeaderOptions,
        sceneStyle: { backgroundColor },
        tabBarActiveTintColor: navigationHeaderOptions.headerTintColor,
        tabBarHideOnKeyboard: true,
        tabBarInactiveTintColor: mutedColor,
        tabBarLabelStyle: { fontFamily: fonts.medium },
        tabBarStyle: { backgroundColor: cardColor, borderTopColor: hairlineColor },
      }}
    >
      <Tabs.Screen name="index" options={{ tabBarIcon: tabIcon('moon', 'moon-outline'), title: 'After Hours' }} />
      <Tabs.Screen
        name="portfolio"
        options={{ tabBarIcon: tabIcon('pie-chart', 'pie-chart-outline'), title: 'Portfolio' }}
      />
      <Tabs.Screen name="news" options={{ tabBarIcon: tabIcon('newspaper', 'newspaper-outline'), title: 'News' }} />
      <Tabs.Screen name="after-hours/[id]" options={{ href: null, title: 'After Hours' }} />
      <Tabs.Screen name="swap/[id]" options={{ href: null, title: 'Swap' }} />
      <Tabs.Screen name="token/[mint]" options={{ href: null, title: 'Token' }} />
      <Tabs.Screen
        name="settings"
        options={{ tabBarIcon: tabIcon('settings', 'settings-outline'), title: 'Settings' }}
      />
    </Tabs>
  )
}
