import type { ReactNode } from 'react'
import { View } from 'react-native'

import { Card, CardHeader } from '@/components/ui/card'

type ListCardProps = {
  title: string
  /** The count of the rows, at the right of the title; left out when it says nothing. */
  count?: number
  children: ReactNode
  testID?: string
}

/**
 * A list as the Angler products show one on a phone: a card with a title row and its count, then rows that each bring a
 * hairline under them; the last hairline lies on the border of the card. 16 from the screen edges, 16 to the next card.
 */
export function ListCard({ children, count, testID, title }: ListCardProps) {
  return (
    <View className="px-4 pb-4" testID={testID}>
      <Card>
        <CardHeader meta={count === undefined ? undefined : String(count)} title={title} />
        <View className="-mb-px">{children}</View>
      </Card>
    </View>
  )
}
