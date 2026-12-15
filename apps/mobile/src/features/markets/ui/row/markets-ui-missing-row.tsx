import { Pressable, View } from 'react-native'

import { Icon } from '@/components/ui/icon'
import { Text } from '@/components/ui/text'
import { TokenLogo } from '@/components/brand/token-logo'
import { TITLE_MEASURE_SLACK } from '@/lib/chart/text-measure'

const NO_PRICE_NOTE = 'No reliable price on Solana right now'

type MarketsUiMissingRowProps = {
  ticker: string
  /** Known for a search result; a followed ticker that is off the board is known by its ticker alone. */
  company?: string
  logoUrl?: string | null
  /** What the row says in place of a price. */
  note?: string
  isFollowed: boolean
  onToggle: (ticker: string) => void
}

/** A stock with no reliable price on Solana now: it can be followed and unfollowed, but it has no screen to open. */
export function MarketsUiMissingRow({
  company,
  isFollowed,
  logoUrl = null,
  note = NO_PRICE_NOTE,
  onToggle,
  ticker,
}: MarketsUiMissingRowProps) {
  return (
    <View className="min-h-17 flex-row items-center gap-3 border-b border-app-hairline py-2 pl-4" testID="missing-row">
      <TokenLogo logoUrl={logoUrl} size="sm" symbol={ticker} />
      <View className="min-w-0 flex-1">
        <Text className="text-row" numberOfLines={1} style={TITLE_MEASURE_SLACK} weight="semibold">
          {company === undefined ? ticker : `${ticker} · ${company}`}
        </Text>
        <Text className="text-label text-app-muted" weight="medium">
          {note}
        </Text>
      </View>
      <Pressable
        accessibilityLabel={`${isFollowed ? 'Unfollow' : 'Follow'} ${ticker}`}
        accessibilityRole="button"
        className="size-12 items-center justify-center"
        onPress={() => onToggle(ticker)}
        testID={`follow-${ticker}`}
      >
        <Icon colorClassName="accent-app-ink" name={isFollowed ? 'star' : 'star-outline'} size={22} />
      </Pressable>
    </View>
  )
}
