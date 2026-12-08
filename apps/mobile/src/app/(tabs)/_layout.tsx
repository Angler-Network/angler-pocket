import Ionicons from '@expo/vector-icons/Ionicons'
import { Tabs } from 'expo-router/js-tabs'
import type { ComponentProps } from 'react'
import type { ColorValue } from 'react-native'

import { fonts } from '@/config'
import { useContentInset } from '@/features/shell/data-access/use-content-inset'
import { useTheme } from '@/features/shell/data-access/use-theme'

type IconName = ComponentProps<typeof Ionicons>['name']

function tabIcon(active: IconName, inactive: IconName) {
  return function TabIcon({ color, focused, size }: { color: ColorValue; focused: boolean; size: number }) {
    return (
      <Ionicons color={typeof color === 'string' ? color : undefined} name={focused ? active : inactive} size={size} />
    )
  }
}

/** The four tabs. A story, a token and a swap are not tabs: the root stack pushes them over these. */
export default function TabsLayout() {
  const { backgroundColor, cardColor, hairlineColor, mutedColor, navigationHeaderOptions } = useTheme()
  const contentInset = useContentInset()

  return (
    <Tabs
      backBehavior="history"
      screenOptions={{
        ...navigationHeaderOptions,
        // The margin replaces the 16 dp the header gives a title, so the title starts at the edge of the cards. On a phone the
        // inset is 0 and the header is the one of the navigation library.
        headerTitleContainerStyle: contentInset > 0 ? { marginLeft: contentInset } : undefined,
        sceneStyle: { backgroundColor },
        tabBarAllowFontScaling: false,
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
      <Tabs.Screen
        name="settings"
        options={{ tabBarIcon: tabIcon('settings', 'settings-outline'), title: 'Settings' }}
      />
    </Tabs>
  )
}
