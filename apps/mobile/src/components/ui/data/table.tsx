import type { PropsWithChildren } from 'react'
import { View } from 'react-native'

import { Text } from '@/components/ui/text'
import { cn } from '@/lib/cn'

type Column = { label: string; align?: 'left' | 'right'; className?: string }

/** The Angler table header: 40 tall, 16 in from the sides, small muted labels in sentence case, numbers right. */
export function TableHeader({ columns }: { columns: readonly Column[] }) {
  return (
    <View className="h-10 flex-row items-center gap-3 border-b border-app-hairline px-4">
      {columns.map(({ align = 'left', className, label }) => (
        <Text
          className={cn('text-caption text-app-muted', align === 'right' && 'text-right', className)}
          key={label}
          numberOfLines={1}
        >
          {label}
        </Text>
      ))}
    </View>
  )
}

type TableRowProps = PropsWithChildren<{ className?: string; last?: boolean; testID?: string }>

/** A table row: a hairline under it (not under the last), 16 in from the sides, 11 above and below. */
export function TableRow({ children, className, last = false, testID }: TableRowProps) {
  return (
    <View
      className={cn(
        'min-h-11 flex-row items-center gap-3 px-4 py-[11px]',
        !last && 'border-b border-app-hairline',
        className,
      )}
      testID={testID}
    >
      {children}
    </View>
  )
}
