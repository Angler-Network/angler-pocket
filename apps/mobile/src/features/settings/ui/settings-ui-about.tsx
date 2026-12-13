import { openBrowserAsync } from 'expo-web-browser'
import { Pressable } from 'react-native'

import { Icon } from '@/components/icon'
import { Text } from '@/components/text'
import { Card, CardHeader } from '@/components/ui/card'
import { TableRow } from '@/components/ui/table'

type AboutLink = { label: string; value: string; url: string }

type SettingsUiAboutProps = {
  /** "0.2.2", the version of the build. */
  version: string
  links: readonly AboutLink[]
}

/** A row that opens its page in the browser of the app: the label left, the address muted right, a chevron. */
function LinkRow({ last, link }: { last: boolean; link: AboutLink }) {
  return (
    <Pressable
      accessibilityHint="Opens in the browser"
      accessibilityRole="link"
      className="active:bg-app-selected"
      onPress={() => void openBrowserAsync(link.url)}
    >
      <TableRow last={last}>
        <Text className="flex-1 text-label">{link.label}</Text>
        <Text className="text-label text-app-muted" numberOfLines={1}>
          {link.value}
        </Text>
        <Icon colorClassName="accent-app-muted" name="chevron-forward" size={16} />
      </TableRow>
    </Pressable>
  )
}

/** The About card of Settings: the version of the app, its website, its code and the Angler products it is part of. */
export function SettingsUiAbout({ links, version }: SettingsUiAboutProps) {
  return (
    <Card testID="about-card">
      <CardHeader title="About" />
      <TableRow>
        <Text className="flex-1 text-label">Version</Text>
        <Text className="text-label text-app-muted">{version}</Text>
      </TableRow>
      {links.map((link, index) => (
        <LinkRow key={link.url} last={index === links.length - 1} link={link} />
      ))}
    </Card>
  )
}
