import { View } from 'react-native'

import { Text } from '@/components/ui/text'
import { Card, CardHeader } from '@/components/ui/data/card'
import { FilterChip } from '@/components/ui/chips/filter-chip'
import { alertRules } from '@/config'
import type { AlertRule } from '@/features/alerts/util/alert-rules'
import { formatUsdCompact } from '@/lib/format/format'

type AlertsUiRuleCardProps = {
  ticker: string
  rule: AlertRule
  /** False until the saved rule is read, so a tap cannot overwrite it. */
  loaded: boolean
  onChange: (patch: Partial<AlertRule>) => void
}

/**
 * Your alert for one stock: how far it must move since the close, and how deep its pool must be, before an alert comes.
 * Off leaves that condition out; both off is the way every stock alerts until it is set.
 */
export function AlertsUiRuleCard({ loaded, onChange, rule, ticker }: AlertsUiRuleCardProps) {
  return (
    <Card testID="alert-rule-card">
      <CardHeader title="Your alert" meta={ticker} />
      <View className="gap-4 px-4 py-4">
        <View className="gap-2">
          <Text className="text-caption text-app-muted">Alert when it moves at least, since the close</Text>
          <View className="flex-row flex-wrap gap-2">
            <FilterChip
              label="Any move"
              onPress={() => loaded && onChange({ minMovePct: null })}
              pressed={rule.minMovePct === null}
              testID="rule-move-any"
            />
            {alertRules.moveChoicesPct.map((pct) => (
              <FilterChip
                key={pct}
                label={`${pct}%`}
                onPress={() => loaded && onChange({ minMovePct: pct })}
                pressed={rule.minMovePct === pct}
                testID={`rule-move-${pct}`}
              />
            ))}
          </View>
        </View>
        <View className="gap-2">
          <Text className="text-caption text-app-muted">Only when its pool holds at least</Text>
          <View className="flex-row flex-wrap gap-2">
            <FilterChip
              label="Any size"
              onPress={() => loaded && onChange({ minLiquidityUsd: null })}
              pressed={rule.minLiquidityUsd === null}
              testID="rule-liquidity-any"
            />
            {alertRules.liquidityChoicesUsd.map((usd) => (
              <FilterChip
                key={usd}
                label={formatUsdCompact(usd)}
                onPress={() => loaded && onChange({ minLiquidityUsd: usd })}
                pressed={rule.minLiquidityUsd === usd}
                testID={`rule-liquidity-${usd}`}
              />
            ))}
          </View>
        </View>
        <Text className="text-caption text-app-faint">
          Saved on this phone. The background check holds an alert back until the move and the pool are met, and the
          alert says why it came.
        </Text>
      </View>
    </Card>
  )
}
