import { Chip } from 'heroui-native/chip'
import { View } from 'react-native'

import { Card } from '@/components/card'
import { Text } from '@/components/text'
import { ellipsify } from '@/features/wallet/util/ellipsify'

type PortfolioUiSeekerHeaderProps = {
  address: string
  /** The primary .skr name; null or undefined when the wallet has none. */
  domain: string | null | undefined
  isSeekerVerified: boolean | undefined
}

/** Shows the Seeker identity of a wallet, and nothing at all for a wallet without one. */
export function PortfolioUiSeekerHeader({ address, domain, isSeekerVerified }: PortfolioUiSeekerHeaderProps) {
  if (!domain && !isSeekerVerified) return null

  return (
    <Card className="flex-row items-center justify-between gap-3 p-4">
      <View className="flex-1 gap-0.5">
        <Text numberOfLines={1} weight="semibold">
          {domain ?? ellipsify(address)}
        </Text>
        {domain ? <Text className="text-sm text-app-muted">{ellipsify(address)}</Text> : null}
      </View>
      {isSeekerVerified ? (
        <Chip color="success" size="sm" variant="soft">
          Seeker verified
        </Chip>
      ) : null}
    </Card>
  )
}
