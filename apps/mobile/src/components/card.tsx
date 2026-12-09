import { cn } from '@/lib/cn'
import type { PropsWithChildren } from 'react'
import { View } from 'react-native'

type CardProps = PropsWithChildren<{ className?: string; testID?: string }>

export function Card({ children, className, testID }: CardProps) {
  return (
    <View className={cn('rounded-card border border-app-hairline bg-app-card', className)} testID={testID}>
      {children}
    </View>
  )
}
