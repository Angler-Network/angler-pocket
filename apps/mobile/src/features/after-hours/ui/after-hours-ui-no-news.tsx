import { Card } from '@/components/ui/data/card'
import { Text } from '@/components/ui/text'

/** In place of the story card of a stock that has no story: the screen is the price, the chart and the trade. */
export function AfterHoursUiNoNews() {
  return (
    <Card className="p-4" testID="no-news-card">
      <Text className="text-label text-app-muted">No news since the close</Text>
    </Card>
  )
}
