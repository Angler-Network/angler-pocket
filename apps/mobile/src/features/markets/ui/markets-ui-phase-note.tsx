import { Text } from '@/components/ui/text'

/** One line under the header that says why the list looks as it does. */
export function MarketsUiPhaseNote({ text }: { text: string }) {
  return (
    <Text className="px-4 pt-3 text-label text-app-muted" testID="phase-note">
      {text}
    </Text>
  )
}
