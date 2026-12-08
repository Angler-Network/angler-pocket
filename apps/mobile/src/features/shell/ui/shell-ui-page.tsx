import { ScrollView, View, type ScrollViewProps } from 'react-native'
import type { PropsWithChildren, ReactNode } from 'react'
import { cn } from 'heroui-native/utils'

type ShellUiPageProps = PropsWithChildren<{
  contentClassName?: string
  /** Pinned under the scrolling content, for the actions of a screen. */
  footer?: ReactNode
  refreshControl?: ScrollViewProps['refreshControl']
}>

export function ShellUiPage({ children, contentClassName, footer, refreshControl }: ShellUiPageProps) {
  return (
    <View className="flex-1 bg-app-panel">
      <ScrollView
        className="flex-1"
        contentContainerClassName="items-center px-4 py-3"
        contentInsetAdjustmentBehavior="automatic"
        refreshControl={refreshControl}
      >
        <View className={cn('w-full max-w-content gap-5', contentClassName)}>{children}</View>
      </ScrollView>
      {footer}
    </View>
  )
}
