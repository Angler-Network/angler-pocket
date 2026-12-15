import { Text } from '@/components/ui/text'

/** The wallet refused or failed to sign or send. The text is the message of the wallet. */
export function SwapUiWalletError({ message }: { message: string }) {
  return (
    <Text accessibilityRole="alert" className="px-1 text-label text-app-danger">
      {message}
    </Text>
  )
}
