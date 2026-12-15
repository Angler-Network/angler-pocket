import { Pressable, TextInput, View } from 'react-native'

import { Icon } from '@/components/ui/icon'
import { stockSearch } from '@/config'

type MarketsUiSearchFieldProps = {
  text: string
  onChangeText: (text: string) => void
  onClose: () => void
  /** For the color of the hint text, which a className cannot set. */
  placeholderColor: string
}

export function MarketsUiSearchField({ onChangeText, onClose, placeholderColor, text }: MarketsUiSearchFieldProps) {
  return (
    <View className="flex-row items-center gap-2 px-4 py-2">
      <TextInput
        accessibilityLabel="Search stocks"
        autoCapitalize="none"
        autoCorrect={false}
        autoFocus
        className="h-12 min-w-0 flex-1 rounded-control border border-app-field-border bg-app-field px-4 font-sora-medium text-row text-app-ink"
        maxLength={stockSearch.maxLength}
        onChangeText={onChangeText}
        placeholder="Ticker or company"
        placeholderTextColor={placeholderColor}
        returnKeyType="search"
        testID="search-input"
        value={text}
      />
      <Pressable
        accessibilityLabel="Close search"
        accessibilityRole="button"
        className="size-12 items-center justify-center rounded-control active:bg-app-chip"
        onPress={onClose}
        testID="search-close"
      >
        <Icon colorClassName="accent-app-ink" name="close" size={22} />
      </Pressable>
    </View>
  )
}
