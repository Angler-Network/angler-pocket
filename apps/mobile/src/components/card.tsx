import { cn } from 'heroui-native/utils'
import type { PropsWithChildren } from 'react'
import { View } from 'react-native'

type CardProps = PropsWithChildren<{ className?: string }>

export function Card({ children, className }: CardProps) {
  return <View className={cn('rounded-card border border-app-hairline bg-app-card', className)}>{children}</View>
}
