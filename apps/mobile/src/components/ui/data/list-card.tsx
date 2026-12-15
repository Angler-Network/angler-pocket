import type { ReactNode } from 'react'
import { View } from 'react-native'

import { Card, CardHeader } from '@/components/ui/data/card'
import { TableHeader } from '@/components/ui/data/table'

type ListCardProps = {
  title: string
  /** The count of the rows, at the right of the title; left out when it says nothing. */
  count?: number
  children: ReactNode
  /** The labels of a table header row under the title, as on the Angler Trade markets table. */
  columns?: Parameters<typeof TableHeader>[0]['columns']
  testID?: string
}

/**
 * A list as the Angler products show one on a phone: a card with a title row and its count, then rows that each bring a
 * hairline under them; the last hairline lies on the border of the card. 16 from the screen edges, 16 to the next card.
 */
export function ListCard({ children, columns, count, testID, title }: ListCardProps) {
  return (
    <View className="px-4 pb-4" testID={testID}>
      <Card>
        <CardHeader meta={count === undefined ? undefined : String(count)} title={title} />
        {columns === undefined ? null : <TableHeader columns={columns} />}
        <View className="-mb-px">{children}</View>
      </Card>
    </View>
  )
}
