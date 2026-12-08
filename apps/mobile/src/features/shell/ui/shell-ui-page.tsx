import { ScrollView, View, type ScrollViewProps } from 'react-native'
import type { PropsWithChildren } from 'react'
import { cn } from 'heroui-native/utils'

type ShellUiPageProps = PropsWithChildren<{
  contentClassName?: string
  refreshControl?: ScrollViewProps['refreshControl']
}>

export function ShellUiPage({ children, contentClassName, refreshControl }: ShellUiPageProps) {
  return (
    <ScrollView
      className="flex-1 bg-app-panel"
      contentContainerClassName="items-center px-4 py-3"
      contentInsetAdjustmentBehavior="automatic"
      refreshControl={refreshControl}
    >
      <View className={cn('w-full max-w-content gap-5', contentClassName)}>{children}</View>
    </ScrollView>
  )
}
