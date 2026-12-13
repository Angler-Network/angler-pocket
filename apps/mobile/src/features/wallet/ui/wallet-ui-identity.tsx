import { Chip } from 'heroui-native/chip'
import { View } from 'react-native'

import { DemoChip } from '@/components/demo-chip'
import { Text } from '@/components/text'
import { ellipsify } from '@/features/wallet/util/ellipsify'

type WalletUiIdentityProps = {
  address: string
  /** The primary .skr name; null or undefined when the wallet has none or the lookup is not done. */
  domain: string | null | undefined
  isDemo: boolean
  isSeekerVerified: boolean | undefined
}

/** The height is fixed, so the name and the badge arriving late do not move what sits below. */
export function WalletUiIdentity({ address, domain, isDemo, isSeekerVerified }: WalletUiIdentityProps) {
  return (
    <View className="min-h-12 flex-row items-center justify-between gap-3">
      <View className="flex-1 gap-0.5">
        <Text numberOfLines={1} weight="semibold">
          {domain ?? ellipsify(address)}
        </Text>
        {domain ? <Text className="text-label text-app-muted">{ellipsify(address)}</Text> : null}
      </View>
      {isDemo ? (
        <DemoChip />
      ) : isSeekerVerified ? (
        <Chip className="rounded-md" color="success" size="sm" variant="soft">
          Seeker verified
        </Chip>
      ) : null}
    </View>
  )
}
