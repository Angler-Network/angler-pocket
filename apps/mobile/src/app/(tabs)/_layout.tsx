import Ionicons from '@expo/vector-icons/Ionicons'
import { Tabs } from 'expo-router/js-tabs'
import type { ComponentProps } from 'react'
import type { ColorValue } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'

import { fonts } from '@/config'
import { useContentInset } from '@/features/shell/data-access/use-content-inset'
import { useTheme } from '@/features/shell/data-access/use-theme'

type IconName = ComponentProps<typeof Ionicons>['name']

// The tab bar of Angler Trade on a phone: 56 tall, a 22 icon in the accent when selected, a small label in ink or muted.
const TAB_BAR_HEIGHT = 56
const TAB_ICON_SIZE = 22
const TAB_LABEL_SIZE = 12

function tabIcon(active: IconName, inactive: IconName, accentColor: string) {
  return function TabIcon({ color, focused }: { color: ColorValue; focused: boolean }) {
    const tint = focused ? accentColor : typeof color === 'string' ? color : undefined
    return <Ionicons color={tint} name={focused ? active : inactive} size={TAB_ICON_SIZE} />
  }
}

/** The three tabs. A story, a token and a swap are not tabs: the root stack pushes them over these. */
export default function TabsLayout() {
  const { accentColor, backgroundColor, hairlineColor, mutedColor, navigationHeaderOptions } = useTheme()
  const contentInset = useContentInset()
  const { bottom } = useSafeAreaInsets()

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
        tabBarLabelStyle: { fontFamily: fonts.medium, fontSize: TAB_LABEL_SIZE },
        tabBarStyle: { backgroundColor, borderTopColor: hairlineColor, height: TAB_BAR_HEIGHT + bottom },
      }}
    >
      <Tabs.Screen
        name="index"
        options={{
          headerShown: false,
          tabBarIcon: tabIcon('stats-chart', 'stats-chart-outline', accentColor),
          title: 'Markets',
        }}
      />
      <Tabs.Screen
        name="portfolio"
        options={{ tabBarIcon: tabIcon('pie-chart', 'pie-chart-outline', accentColor), title: 'Portfolio' }}
      />
      <Tabs.Screen
        name="settings"
        options={{ tabBarIcon: tabIcon('settings', 'settings-outline', accentColor), title: 'Settings' }}
      />
    </Tabs>
  )
}
