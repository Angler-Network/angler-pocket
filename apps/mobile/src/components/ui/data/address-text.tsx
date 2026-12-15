import { Text } from '@/components/ui/text'
import { cn } from '@/lib/cn'
import { shortAddress } from '@/lib/format/short-address'

type AddressTextProps = {
  address: string
  /** The size and colour; the default is a muted caption. */
  className?: string
}

/** An address or mint in the mono face, cut to "78cqwR…SaK4"; a screen reader gets the whole value. */
export function AddressText({ address, className }: AddressTextProps) {
  return (
    <Text
      accessibilityLabel={address}
      className={cn('text-caption text-app-muted', className, 'font-mono')}
      numberOfLines={1}
    >
      {shortAddress(address)}
    </Text>
  )
}
