import { Card } from '@/components/card'
import { ListRow } from '@/components/list-row'

/** The way to the news about the holdings, until the news sits inside the portfolio. */
export function PortfolioUiNewsLink({ onPress }: { onPress: () => void }) {
  return (
    <Card className="overflow-hidden">
      <ListRow onPress={onPress} subtitle="Stories about the tokens you hold" title="News about your tokens" />
    </Card>
  )
}
