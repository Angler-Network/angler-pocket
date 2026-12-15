import { View } from 'react-native'

import { Text } from '@/components/ui/text'

type AfterHoursUiTitleProps = {
  /** The company, as the title. */
  company: string
  /** The token, as the line under it, for example "NVDAx". */
  symbol: string
}

/** The title of the stock screen: the company first, the token second. */
export function AfterHoursUiTitle({ company, symbol }: AfterHoursUiTitleProps) {
  return (
    <View>
      <Text className="text-row" numberOfLines={1} weight="semibold">
        {company}
      </Text>
      <Text className="text-caption text-app-muted" numberOfLines={1}>
        {symbol} on Solana
      </Text>
    </View>
  )
}
